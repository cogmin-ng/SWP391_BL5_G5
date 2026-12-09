/**
 * @typedef {{id:string,actorId:string,action:string,targetId:string,reason:string,createdAt:string}} AuditEntry
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: adminData(), createStaff(values), changeAccount(values); audit read-only.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
