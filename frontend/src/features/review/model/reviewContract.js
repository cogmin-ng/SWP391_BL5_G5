/**
 * @typedef {{id:string,userId:string,status:string,index:number,questions:Array,answers:Array,results:Array}} Quiz
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: startQuiz({kind,count,level,mode}), getQuiz(), answerQuiz({answer}), nextQuiz().
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
