/**
 * @typedef {{id:string,level:string,order:number,title:string,current:Object}} GrammarPoint
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: getGrammar(id), submitGrammar({pointId,versionId,answers,operationId}); mastery belongs to BF-02.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
