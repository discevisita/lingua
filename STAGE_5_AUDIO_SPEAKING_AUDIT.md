# LINGUA Stage 5 — Listening & Speaking Audit

Date: 2026-12-06

## Scope and findings
- Reviewed Lexis, Context, and Pathway speech-related code and page loading order.
- Confirmed that all three modules used browser speech synthesis, but voice selection was inconsistent. Lexis and Context could fall back to a non-US English voice; Pathway used a generic en-US locale setting.
- Confirmed that Pathway already contains microphone recording and playback through getUserMedia and MediaRecorder. The interface correctly states that recordings are self-review only and are not automatically scored.
- Context story playback supports both a supplied audio file and browser speech synthesis. Lexis includes word/example playback controls.

## Changes
- Added shared/core/american-speech.js as a single speech utility for all modules.
- Voice selection now prefers an installed US English (en-US) voice, with Samantha prioritized when available. It does not deliberately fall back to en-GB. If no en-US voice is installed, the browser receives the en-US language hint and may use its own platform fallback.
- Integrated the shared voice utility into Lexis, Context, and Pathway.
- Updated page script versions and service-worker cache version/assets to ensure the shared helper and updated application scripts are loaded.

## Verification
- Checked the helper is loaded before each module's application script.
- Checked each module calls the shared American voice selector or utterance factory.
- Checked the service-worker precache includes the new helper and updated script URLs.
- Reviewed the existing Pathway recorder flow: microphone permission is requested on user action; MediaRecorder captures audio; playback is enabled after recording; microphone tracks are stopped after recording.
- Existing browser speech synthesis and recording are browser/device dependent. Actual microphone permission, audio playback, and voice availability must be confirmed in the user's browser/device after deployment.

## Known limitations (not represented as completed functionality)
- There is no automatic phoneme-level pronunciation assessment or speech scoring. The recorder enables playback and self-review only.
- Speech synthesis voice availability depends on the operating system/browser and installed voices; the app can request en-US but cannot install a voice.
- No dedicated professionally recorded audio library was added in this stage.
