/**
 * @typedef {{id:string,userId:string,message:string,to:string,read:boolean,createdAt:string}} Notification
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: notifications(), markRead(id); opening links rechecks target permissions.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
