/**
 * @typedef {{items:Array,progress:Object,activity:Array,user:Object,now:string}} ProgressSnapshot
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * S24 reads getLearningProgress(level); mastery and XP outcomes owned by BF-02.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
