/**
 * @typedef {{id:string,userId:string,status:string,experience:string,certificate:string,specialty:string,region:string,contact:string,publicFields:Array}} TeacherApplication
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: teacherDirectory(), teacherApplication(), submitApplication(values), withdrawApplication(id), changeTeacher(values); approval BF-01, suspension BF-05.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
