# Keep completed Alpha cards in place and simplify Swarm location cards

Apply the independent patch on hosted [#407](https://github.com/Aalund21/pokemmo-companion/pull/407) `7256ead2e6713fdb64340120eab5bf138d8a6bfb`. No changes to shared branches, deployments, report credentials/permissions, or the running game.

```sh
git apply --check docs/reference/v5-hosted-alpha-undo-swarm-spot.patch
git apply docs/reference/v5-hosted-alpha-undo-swarm-spot.patch
```

- A non-expired Alpha remains in its feed position when marked done, with a green Completed badge and a visible Undo completion control. Countdown hides while done; Undo restores it only if the report still qualifies. Expired cards age into history normally; completion is exact-report/per-character and never signals a catch to the server.
- Swarm artwork and a compact location area sit above the actions. Move the long coverage paragraph and artwork credit into disclosures. Area map opens the matching Atlas area, not an inferred spawn tile; the UI explicitly says the exact spot is not verified. Navigate uses the same existing area-level routing.
- If the trusted provider message includes an embed image or Components V2 media gallery and its original-message link is already approved/enabled, show Original illustration. This retains only media presence, never a media URL, caption, body, coordinates or copied artwork. An illustration is not verified tile data. Exact positions still need a report tied to a reviewed map/tile; the older fictional map illustration shared privately is design only.
- Validated 1,778 unit tests, synthetic authenticated Chromium world feed at 320/390/1280 (Alpha mark → visible → undo → reload persistence, disclosure visibility, media-presence link, Atlas area and navigation) plus Dashboard roamer regression at 320/390/1280. No real credentials or requests to Discord in these tests. No native iPhone check or deployment.
