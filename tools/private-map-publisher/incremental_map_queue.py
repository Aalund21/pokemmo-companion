"""Private, single-candidate map release queue. Nothing writes unless --apply is supplied.

Only trusted writers submit an approval manifest. The beta never reads the inbox.
The worker runs once per invocation (suitable for a private scheduled job).
"""
import argparse
import hashlib
import json
import os
import re
import tempfile
from pathlib import Path

MANIFEST = 'maps/v1/inbox/approved.json'
PREFIX = 'maps/v1/inbox/source/'
MAX_MANIFEST = 4096
MAX_SOURCE = 100 * 1024 * 1024
DIGEST = re.compile(r'[0-9a-f]{64}')

class QueueError(RuntimeError):
    pass

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def digest(value):
    return isinstance(value, str) and DIGEST.fullmatch(value) is not None

def unique_pairs(pairs):
    result = {}
    for k, v in pairs:
        if k in result:
            raise QueueError('Duplicate manifest key')
        result[k] = v
    return result

def parse_manifest(raw):
    if not isinstance(raw, bytes) or not 1 <= len(raw) <= MAX_MANIFEST:
        raise QueueError('Invalid approval manifest size')
    try:
        m = json.loads(raw.decode('utf-8'), object_pairs_hook=unique_pairs)
    except (ValueError, UnicodeError) as exc:
        raise QueueError('Invalid approval manifest JSON') from exc
    if (not isinstance(m, dict) or set(m) != {'schema','sourceSha256','sourceBytes','expectedRelease','targetRelease'}
        or type(m['schema']) is not int or m['schema'] != 1
        or not digest(m['sourceSha256']) or not digest(m['targetRelease'])
        or (m['expectedRelease'] is not None and not digest(m['expectedRelease']))
        or type(m['sourceBytes']) is not int or not 1 <= m['sourceBytes'] <= MAX_SOURCE):
        raise QueueError('Invalid approval manifest fields')
    return m

def encode_manifest(source_hash, size, expected, target):
    raw = json.dumps(dict(schema=1, sourceSha256=source_hash, sourceBytes=size,
                          expectedRelease=expected, targetRelease=target),
                     separators=(',', ':')).encode('utf-8')
    parse_manifest(raw)
    return raw

def source_key(m):
    return PREFIX + m['sourceSha256'] + '.html'

def missing(exc):
    # Only definitely absent objects are treated as absent; auth/network errors propagate.
    return str(getattr(exc, 'response', {}).get('Error', {}).get('Code', '')) in ('NoSuchKey','NotFound','404')

def read_approval(client, bucket):
    try:
        response = client.get_object(Bucket=bucket, Key=MANIFEST)
    except Exception as exc:
        if missing(exc):
            return None, None
        raise
    body = response['Body']
    try:
        size = response.get('ContentLength')
        if type(size) is not int or not 1 <= size <= MAX_MANIFEST:
            raise QueueError('Invalid approval manifest size')
        raw = body.read(size + 1)
        tag = response.get('ETag')
        if len(raw) != size or not isinstance(tag, str) or not tag:
            raise QueueError('Invalid approval manifest response')
        parse_manifest(raw)
        return raw, tag
    finally:
        body.close()

def active_id(client, bucket, read_active):
    raw, _ = read_active(client, bucket)
    return sha(raw) if raw is not None else None

def stage_download(client, bucket, m, path):
    response = client.get_object(Bucket=bucket, Key=source_key(m))
    body = response['Body']
    n = 0
    h = hashlib.sha256()
    try:
        if response.get('ContentLength') != m['sourceBytes']:
            raise QueueError('Candidate length mismatch')
        with path.open('xb') as out:
            while True:
                chunk = body.read(min(1024 * 1024, m['sourceBytes'] - n + 1))
                if not chunk:
                    break
                n += len(chunk)
                if n > m['sourceBytes']:
                    raise QueueError('Candidate exceeds approved length')
                h.update(chunk)
                out.write(chunk)
        if n != m['sourceBytes'] or h.hexdigest() != m['sourceSha256']:
            raise QueueError('Candidate does not match approved bytes')
    finally:
        body.close()

def run_once(client, bucket, *, read_active, prepare, publish, apply=False, workers=8):
    """Read a fixed inbox and activate only the exact reviewed candidate, never arbitrary keys."""
    raw, tag = read_approval(client, bucket)
    if raw is None:
        return {'status':'idle'}
    m = parse_manifest(raw)
    current = active_id(client, bucket, read_active)
    if current == m['targetRelease']:
        return {'status':'already-active', 'release':current}
    if current != m['expectedRelease']:
        return {'status':'conflict', 'activeRelease':current, 'expectedRelease':m['expectedRelease']}
    with tempfile.TemporaryDirectory(prefix='private-map-queue-') as tmp:
        path = Path(tmp) / 'candidate.html'
        stage_download(client, bucket, m, path)
        root, store, plan = prepare(path, m['sourceSha256'])
        if plan['release'] != m['targetRelease']:
            raise QueueError('Built release does not match the approved target digest')
        # An approval replacement while downloading is not consent to publish this candidate.
        if read_approval(client, bucket) != (raw, tag):
            return {'status':'approval-changed'}
        if not apply:
            return {'status':'ready', 'release':plan['release'], 'objects':plan['objects'], 'objectBytes':plan['objectBytes']}
        # The existing publisher independently checks provider CAS support, verifies
        # every reachable object, and atomically activates against the expected prior release.
        result = publish(root, store, client, bucket, m['expectedRelease'], workers)
        if result.get('release') != m['targetRelease'] or result.get('activated') is not True:
            raise QueueError('Publication was not confirmed')
        return {'status':'activated', **result}

def submit(client, bucket, path, *, expected_source, expected_release, read_active,
           prepare, verify_source, provider_checks, apply=False):
    """Review locally, then optionally stage source and atomically publish an approval."""
    if not digest(expected_source) or (expected_release is not None and not digest(expected_release)):
        raise QueueError('Invalid expected digest')
    with Path(path).open('rb') as stream:
        source = stream.read(MAX_SOURCE + 1)
    if not 1 <= len(source) <= MAX_SOURCE or sha(source) != expected_source:
        raise QueueError('Candidate source digest or length mismatch')
    # Build the exact same verified byte sequence that will be staged.
    with tempfile.TemporaryDirectory(prefix='private-map-submit-') as tmp:
        copy = Path(tmp) / 'candidate.html'
        copy.write_bytes(source)
        _, _, plan = prepare(copy, expected_source)
    raw = encode_manifest(expected_source, len(source), expected_release, plan['release'])
    m = parse_manifest(raw)
    if not apply:
        return {'status':'review', 'approval':m, 'objects':plan['objects'], 'objectBytes':plan['objectBytes']}
    current = active_id(client, bucket, read_active)
    if current == m['targetRelease']:
        return {'status':'already-active', 'release':current}
    if current != expected_release:
        return {'status':'conflict', 'activeRelease':current, 'expectedRelease':expected_release}
    previous, tag = read_approval(client, bucket)
    if previous == raw:
        # Don't replace identical approvals or repeat the provider probe.
        if not verify_source(client, bucket, source_key(m), source):
            raise QueueError('Approved source is missing')
        return {'status':'already-queued', 'release':m['targetRelease']}
    if previous is not None:
        pending = parse_manifest(previous)
        if pending['expectedRelease'] == current and pending['targetRelease'] != current:
            return {'status':'pending-conflict', 'pendingRelease':pending['targetRelease']}
    provider_checks(client, bucket)
    key = source_key(m)
    if not verify_source(client, bucket, key, source):
        try:
            client.put_object(Bucket=bucket, Key=key, Body=source,
                              ContentType='application/octet-stream', Metadata={'sha256':expected_source}, IfNoneMatch='*')
        except Exception as exc:
            if str(getattr(exc,'response',{}).get('Error',{}).get('Code','')) not in ('PreconditionFailed','412'):
                raise
        if not verify_source(client, bucket, key, source):
            raise QueueError('Staged candidate was not verified')
    if active_id(client, bucket, read_active) != expected_release:
        return {'status':'conflict', 'expectedRelease':expected_release}
    condition = {'IfMatch':tag} if tag else {'IfNoneMatch':'*'}
    client.put_object(Bucket=bucket, Key=MANIFEST, Body=raw, ContentType='application/json',
                      Metadata={'sha256':sha(raw)}, **condition)
    actual, _ = read_approval(client, bucket)
    if actual != raw:
        raise QueueError('Approval was not confirmed')
    return {'status':'queued', 'release':m['targetRelease']}

def main():
    from incremental_map_activate import active
    from incremental_map_publish import prepare, run_publish, check_conditions
    from incremental_map_uploader import client_config, get_verified
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    run = sub.add_parser('run', help='Check the private inbox once')
    run.add_argument('--apply', action='store_true')
    run.add_argument('--workers', type=int, default=4, choices=range(1,17))
    add = sub.add_parser('submit', help='Build an approved manifest; optionally stage it privately')
    add.add_argument('preview', type=Path)
    add.add_argument('--source-sha256', required=True)
    prior = add.add_mutually_exclusive_group(required=True)
    prior.add_argument('--initial', action='store_true')
    prior.add_argument('--expected-release')
    add.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    # Local review requires no credentials/network. The run command is always remote read-only by default.
    client, bucket = (client_config(os.environ) if args.command=='run' or args.apply else (None, None))
    if args.command == 'run':
        result = run_once(client,bucket,read_active=active,prepare=prepare,publish=run_publish,
                          apply=args.apply,workers=args.workers)
    else:
        result = submit(client,bucket,args.preview,expected_source=args.source_sha256,
                        expected_release=args.expected_release,read_active=active,prepare=prepare,
                        verify_source=get_verified,provider_checks=check_conditions,apply=args.apply)
    print(json.dumps(result,indent=2))

if __name__ == '__main__':
    main()
