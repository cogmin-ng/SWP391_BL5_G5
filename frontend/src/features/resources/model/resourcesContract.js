/**
 * @typedef {{id:string,title:string,level:string,url:string,source:string}} ReferenceResource
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: listResources(), saveResource(values), removeResource(id), pronunciationData(); kana game calls BF-02 Quiz contract.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
