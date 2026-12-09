/**
 * @typedef {{id:string,status?:string,removed?:boolean,source:string,reviewed?:boolean}} ModerationTarget
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: moderationData(), moderate({kind,contentId,action,reason}); questions/groups use removed flags, not HIDDEN.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
