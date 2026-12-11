export { LocalBrain, localBrain, detectSmallTalk, type SmallTalkId } from './LocalBrain';
export { RemoteBrain, isRemoteEnabled, type RemoteBrainOptions, type RemoteTransport } from './RemoteBrain';
export { detectLiveIntent, runLiveIntent, firstNameInitial, LIVE_TEXT, type LiveIntentId } from './liveIntents';
export { matchKnowledge, rankEntries, fallbackResult, MATCH_THRESHOLD, CLARIFY_MARGIN, MATCH_WEIGHTS } from './match';
export { checkSafety, isEmergency, safetyResult, EMERGENCY_TEXT, MEDICAL_TEXT, PRIVACY_TEXT, EMERGENCY_NUMBER } from './safety';
export { normalize, tokenize, stem, levenshtein } from './normalize';
