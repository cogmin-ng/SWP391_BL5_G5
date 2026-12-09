/**
 * @typedef {{id:string,userId:string,targetType:string,targetId?:string,description:string,status:string,note?:string}} Report
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: sendReport(values), reports(), resolveReport({reportId,status,note}); BF-03 report routing, BF-01 feedback.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
