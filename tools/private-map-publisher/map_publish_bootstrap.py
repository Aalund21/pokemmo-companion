"""Review or queue existing pinned private fallback objects. Never activate a map.
No uploads from the Library are needed for these specific fallback versions.
Apply only after separate approval; scheduled workers must not invoke this script.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile
from incremental_map_queue import QueueError

# The exact keys and pins already used by the live beta. No arbitrary object keys.
PINS = {
    'fourRegions': ('four_region_v30.html', 15097383, 'aaa52909e2f51cb82157bc958b38f3de2d7bac5603b19d3215f8b93b175dda48'),
    'unova': ('unova_overview_v122.zip', 65971279, 'd3c4a7052ca0d1180ce1e63c083f2e5697ff13f9ebf04265f22fe8bb67758db7'),
}

def fetch_verified(client, bucket, pin, path):
    """Bound the private download and verify actual bytes, not claimed metadata."""
    key, size, digest = pin
    response = client.get_object(Bucket=bucket, Key=key)
    body = response['Body']
    try:
        if type(response.get('ContentLength')) is not int or response['ContentLength'] != size:
            raise QueueError('Fallback length mismatch')
        hasher = hashlib.sha256()
        n = 0
        with path.open('xb') as output:
            while True:
                chunk = body.read(min(1024 * 1024, size - n + 1))
                if not chunk:
                    break
                n += len(chunk)
                if n > size:
                    raise QueueError('Fallback exceeds pinned length')
                hasher.update(chunk)
                output.write(chunk)
        if n != size or hasher.hexdigest() != digest:
            raise QueueError('Fallback does not match pinned bytes')
    finally:
        body.close()

def bootstrap(client, bucket, region, *, read_current, read_pending, submit, apply=False):
    """Check existing release state first; never replace a newer or pending release."""
    pin = PINS[region]
    if read_current() is not None:
        return {'status': 'active-exists', 'region': region}
    if read_pending() is not None:
        return {'status': 'pending-exists', 'region': region}
    with tempfile.TemporaryDirectory(prefix='private-map-bootstrap-') as tmp:
        path = Path(tmp) / ('candidate.zip' if region == 'unova' else 'candidate.html')
        fetch_verified(client, bucket, pin, path)
        # A concurrent approval or activation during download must not be overwritten.
        if read_current() is not None:
            return {'status': 'active-exists', 'region': region}
        if read_pending() is not None:
            return {'status': 'pending-exists', 'region': region}
        # The existing submitter performs independent verification and conditional
        # queue writes against the absent initial pointer. It never activates.
        result = submit(path, pin[2], apply)
        return {'region': region, 'sourceBytes': pin[1], **result}

def main():
    from incremental_map_activate import active
    from incremental_map_publish import prepare, check_conditions
    from incremental_map_uploader import client_config, get_verified
    import incremental_map_queue as four
    import unova_map_queue as unova
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--region', choices=tuple(PINS), required=True)
    p.add_argument('--reader-dir', help='Trusted beta v5-preview directory; required for Unova')
    p.add_argument('--apply', action='store_true', help='Queue the pinned existing source for initial activation')
    args = p.parse_args()
    if args.region == 'unova' and not args.reader_dir:
        p.error('--reader-dir is required for Unova')
    client, bucket = client_config(os.environ)
    if args.region == 'fourRegions':
        current = lambda: four.active_id(client, bucket, active)
        pending = lambda: four.read_approval(client, bucket)[0]
        submit = lambda path, digest, apply: four.submit(
            client, bucket, path, expected_source=digest, expected_release=None,
            read_active=active, prepare=prepare, verify_source=get_verified,
            provider_checks=check_conditions, apply=apply)
    else:
        current = lambda: unova.active_id(client, bucket)[0]
        pending = lambda: unova.read_small(client, bucket, unova.APPROVED, True)[0]
        submit = lambda path, digest, apply: unova.submit(
            client, bucket, path, expected_source=digest, expected_release=None,
            validate=lambda p, pin: unova.validate_archive(p, pin, args.reader_dir),
            verify=get_verified, probe=check_conditions, apply=apply)
    try:
        result = bootstrap(client, bucket, args.region, read_current=current,
                           read_pending=pending, submit=submit, apply=args.apply)
    except Exception as exc:
        # Provider URLs and credentials are not printed in job logs.
        print(json.dumps({'status':'error','errorType':type(exc).__name__}))
        raise SystemExit(1)
    print(json.dumps(result, indent=2))

if __name__ == '__main__':
    main()
