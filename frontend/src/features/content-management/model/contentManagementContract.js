/**
 * @typedef {{id:string,status:string,level:string,source:string,reviewed?:boolean}} ContentRecord
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: contentData(), importData({text,format,kind}), saveDictionary(values), saveTopic(values), saveQuestion(values), saveExam(values), publishExam(id), cloneContent(values), saveGrammar(values), newGrammarVersion(id), publishGrammar(values), transitionContent(values).
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
