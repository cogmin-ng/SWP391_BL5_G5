/**
 * @typedef {{action:string,target:Object,reasonRequired:boolean,mandatory:boolean}} Confirmation
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: onConfirm(reason) -> Promise, onClose(confirmed); owning feature checks authorization/lifecycle.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
