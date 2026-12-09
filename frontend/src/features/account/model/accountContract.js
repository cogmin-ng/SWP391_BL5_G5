/**
 * @typedef {{id:string,name:string,email:string,role:string,status:string,forcePassword?:boolean,settings?:Object}} Account
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: login(email,password), register(values), requestOtp(email), resetPassword(values), changePassword(values), saveSettings(values), requestDeletion(), exportLearning().
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
