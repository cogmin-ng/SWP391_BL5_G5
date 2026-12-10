import { ClassesPage } from './ClassesPage.jsx'
import { TeachersPage } from './TeachersPage.jsx'

export function ClassesWorkspace({ api, session, section, routeParams }) {
  if (section === 'teachers') return <TeachersPage api={api} session={session} />
  return <ClassesPage api={api} session={session} routeParams={routeParams} />
}
