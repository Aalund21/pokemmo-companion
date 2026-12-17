"""Stage immutable map objects in private S3 storage; never activate or delete a release.
Default is an offline plan. --upload explicitly enables writes using separate uploader credentials.
"""
import argparse
import os
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from botocore.exceptions import ClientError
from incremental_map_store import (DIGEST, MAX_BLOB, encode, sha, read_preview, split,
                                   restore, release_tree, tree_entries)

PREFIX = 'maps/v1/'
ENDPOINT = 'https://t3.storageapi.dev'

class IntegrityError(RuntimeError):
    pass

def object_key(digest):
    if not isinstance(digest, str) or not DIGEST.fullmatch(digest):
        raise ValueError('Invalid object digest')
    return PREFIX + 'objects/' + digest[:2] + '/' + digest

def release_key(digest):
    if not isinstance(digest, str) or not DIGEST.fullmatch(digest):
        raise ValueError('Invalid release digest')
    return PREFIX + 'releases/' + digest + '.json'

def error_code(exc):
    return str(exc.response.get('Error', {}).get('Code', ''))

def get_verified(client, bucket, key, expected):
    """Return False only on a definite missing key. Permissions/network errors propagate."""
    try:
        response = client.get_object(Bucket=bucket, Key=key)
    except ClientError as exc:
        if error_code(exc) in ('NoSuchKey', 'NotFound', '404'):
            return False
        raise
    stream = response['Body']
    try:
        if response.get('ContentLength') != len(expected):
            raise IntegrityError('Existing object has incorrect length: ' + key)
        # Read at most the expected bytes plus one; never trust remote metadata alone.
        raw = stream.read(len(expected) + 1)
        if raw != expected:
            raise IntegrityError('Existing object failed byte verification: ' + key)
        return True
    finally:
        stream.close()

def ensure_object(client, bucket, key, raw, upload):
    if get_verified(client, bucket, key, raw):
        return 'reused'
    if not upload:
        return 'missing'
    try:
        # Atomic create-only write. If the provider rejects this condition, fail closed.
        client.put_object(Bucket=bucket, Key=key, Body=raw,
                          ContentType='application/json', IfNoneMatch='*',
                          Metadata={'sha256': sha(raw)})
    except ClientError as exc:
        if error_code(exc) not in ('PreconditionFailed', '412'):
            raise
        if not get_verified(client, bucket, key, raw):
            raise IntegrityError('Concurrent create could not be verified: ' + key) from exc
        return 'reused'
    if not get_verified(client, bucket, key, raw):
        raise IntegrityError('Uploaded object not visible for verification: ' + key)
    return 'uploaded'

def preflight(root, store):
    if len(store) > 100000:
        raise ValueError('Excessive object count')
    for digest, raw in store.items():
        object_key(digest)
        if not isinstance(raw, bytes) or not 0 < len(raw) <= MAX_BLOB or sha(raw) != digest:
            raise IntegrityError('Invalid local object: ' + digest)
    # Track reachable dependencies, rather than uploading unused objects.
    reachable = set()
    def read(digest):
        raw = store[digest]
        reachable.add(digest)
        return raw
    restore(tree_entries(root, read), read)
    return sorted(reachable)

def stage_remote(root, store, client, bucket, *, upload=False, workers=8):
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,61}[a-z0-9]', bucket):
        raise ValueError('Invalid bucket name')
    if type(workers) is not int or not 1 <= workers <= 16:
        raise ValueError('Workers must be 1–16')
    digests = preflight(root, store)
    descriptor = encode(root)
    release_id = sha(descriptor)
    totals = {'uploadedObjects': 0, 'uploadedBytes': 0, 'reusedObjects': 0,
              'missingObjects': 0, 'missingBytes': 0}
    def process(digest):
        raw = store[digest]
        return ensure_object(client, bucket, object_key(digest), raw, upload), len(raw)
    # Threads share a boto3 client, never create credentials or write keys from user paths.
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for status, size in pool.map(process, digests):
            totals[status+'Objects'] += 1
            if status != 'reused':
                totals[status+'Bytes'] += size
    # A descriptor is the commit marker, not a mutable active pointer.
    # No descriptor is created until every reachable object has verified successfully.
    if upload or not totals['missingObjects']:
        descriptor_status = ensure_object(client, bucket, release_key(release_id), descriptor, upload)
    else:
        descriptor_status = 'not-staged'
    return dict(totals, release=release_id, descriptor=descriptor_status,
                descriptorBytes=len(descriptor), activated=False)

def build_preview(path):
    _, data, _ = read_preview(path)
    manifest, objects = split(data)
    return release_tree(manifest, objects)

def client_config(env):
    import boto3
    from botocore.config import Config
    bucket = env.get('MAP_UPLOAD_BUCKET', '')
    access = env.get('MAP_UPLOAD_ACCESS_KEY_ID', '')
    secret = env.get('MAP_UPLOAD_SECRET_ACCESS_KEY', '')
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,61}[a-z0-9]', bucket):
        raise ValueError('Set valid MAP_UPLOAD_BUCKET')
    if not access or not secret or any(c in access+secret for c in '\r\n') or '${{' in access+secret:
        raise ValueError('Set separate uploader credentials in environment, not in source')
    return boto3.client('s3', endpoint_url=ENDPOINT, region_name='auto',
                        aws_access_key_id=access, aws_secret_access_key=secret,
                        config=Config(signature_version='s3v4', s3={'addressing_style': 'virtual'},
                                      connect_timeout=10, read_timeout=30, max_pool_connections=16,
                                      retries={'mode':'standard','max_attempts':3})), bucket

def main():
    import json
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('preview', type=Path)
    p.add_argument('--prior-preview', type=Path, help='Offline estimate against another private preview')
    mode = p.add_mutually_exclusive_group()
    mode.add_argument('--inspect', action='store_true', help='Read/verify remote objects, no writes')
    mode.add_argument('--upload', action='store_true', help='Stage missing objects; no live activation')
    p.add_argument('--workers', type=int, default=8)
    args = p.parse_args()
    root, store = build_preview(args.preview)
    digests = preflight(root, store)
    if args.inspect or args.upload:
        client, bucket = client_config(os.environ)
        result = stage_remote(root, store, client, bucket, upload=args.upload, workers=args.workers)
    else:
        old = set()
        if args.prior_preview:
            oldroot, oldstore = build_preview(args.prior_preview)
            old = set(preflight(oldroot, oldstore))
        added = set(digests) - old
        result = {'mode': 'offline-plan', 'release': sha(encode(root)), 'reachableObjects': len(digests),
                  'newObjects': len(added), 'newBytes': sum(len(store[d]) for d in added),
                  'descriptorBytes': len(encode(root)), 'activated': False}
    print(json.dumps(result, indent=2))

if __name__ == '__main__':
    main()
