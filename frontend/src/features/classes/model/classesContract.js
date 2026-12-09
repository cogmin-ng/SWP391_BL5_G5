/**
 * @typedef {{id:string,classId:string,type:string,status:string,deadline:string,createdAt:string,itemIds?:Array,examId?:string}} Assignment
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: listClasses(teaching), getClass(id,teaching), previewClass(code), joinClass({code,consent}), saveClass(values), changeClass(values), createAssignment(values), getAssignment(id,teaching), saveDeadline(values), closeAssignment(id), getGradebook(classId,assignmentId), saveComment(values).
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
