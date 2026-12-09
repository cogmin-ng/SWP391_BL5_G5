/**
 * @typedef {{items?:Array,progress?:Object,accounts?:Array,applications?:Array}} DashboardSnapshot
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: listLearning(), listClasses(teaching), contentData(), adminData(), reports(), moderationData(); no duplicated domain calculations.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
