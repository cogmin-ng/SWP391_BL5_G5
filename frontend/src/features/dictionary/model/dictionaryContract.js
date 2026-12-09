/**
 * @typedef {{id:string,kind:string,text:string,reading:string,meaning:string,level:string,topicId?:string,verified?:boolean}} DictionaryEntry
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: listLearning(), getItem(id); search/filter is local UI state.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
