/**
 * @typedef {{id:string,passed:boolean,before:Object,after:Object,xp:number,message:string}} WritingResult
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: getItem(id), recordLearning({operationId,itemId,activity,passed}); handwriting scoring is explicitly simulated.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
