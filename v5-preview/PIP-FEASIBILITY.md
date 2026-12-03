# Floating Companion feasibility lab — 2026-12-03

Separate experiment from the passing mobile beta candidate (35f5cc4, Actions run 47190824651). Do not combine until the native iPhone experiment is validated and staff guidance is obtained.

## What is implemented
A standalone `pip-preview.html` page on the isolated beta server displays one of three explicitly synthetic reference cards. A user tap creates a single silent video track from the app's own canvas, and a second tap requests OS-managed native video PiP. No screen or game capture, camera, microphone, overlay injection, network traffic, game input, timer monitoring, real data import or profile changes. The native PiP window is read-only; iOS supplies its controls and edge-docking behavior.

## Dot and owner: phone test
1. Serve this branch with the existing beta-server.cjs via an authorized private HTTPS preview. Open /pip-preview.html in Safari. Do not publish the page or expose plain HTTP externally; keep game closed. No hosted URL is provided by this commit.
2. Select a test card. Tap Prepare local video. Verify the video preview matches the canvas and has no audio. Check diagnostics: canvasStream, ready, webkit, standard and standalone.
3. Tap Open native Picture-in-Picture (or the video controls if supported). Check the real native window appears.
4. Go to the Home Screen or another ordinary non-game app. Try moving, resizing, tucking against the side, tapping the arrow to reopen and returning to Safari. Note whether content remains visible, goes black, stops or is suspended.
5. Return to Safari, change the selected card, verify the preview updates, then close PiP and confirm local video releases. Reprepare and stop. Repeat with screen rotation.
6. Report iPhone model, iOS version, Safari vs installed web app, result of each step and a redacted screenshot of diagnostic flags. No gameplay footage required.

## Limitations and decision gate
- Native video PiP for YouTube/FaceTime does not establish that a canvas-backed MediaStream works. Safari may reject generated video or suspend it when another app is foregrounded. Apple exposes native video PiP APIs; the W3C describes using canvas captureStream; WebKit issue 303885 documents Home Screen web app incompatibility. See sources in issue #39.
- No background refresh promises. No full interactive HTML window on iPhone through video PiP. If this mechanism is unsupported, consider a separate user-generated static media clip or native AVPictureInPictureController feasibility review, not bypassing OS/game restrictions.
- Test with game closed first; ask PokeMMO staff whether independent read-only native PiP reference displays are permitted before in-game testing. A new account is appropriate for ordinary storyline verification, not a method to infer authorization from absence of enforcement.
- Four focused unit callbacks passed in isolated JS harness (synthetic stream lifecycle, API selection, unsupported/unready cases, unexpected audio rejection). Syntax checked. Real iOS/browser integration not executed. No deployment.
