import { BehaviorSubject, distinctUntilChanged, filter, Observable } from 'rxjs'
import { v4, validate, version } from 'uuid'
import { MergedId } from '../../types'
import { TABLE_ID_KEY, USER_ID_KEY } from './constant'

const currentTableId = new BehaviorSubject<string>('')

// The table on screen: services follow it to switch tables without a reload.
export const tableId$: Observable<string> = currentTableId.pipe(
  filter((tableId) => !!tableId),
  distinctUntilChanged(),
)

export const randomId = () => v4()

export const validateUuid = (uuid: string): boolean => {
  return validate(uuid) && version(uuid) === 4
}

export const getTableId = (): string => currentTableId.value

// The table from the URL, else the last one opened here, else a new one.
export const enterTable = (routeTableId: string | null): string => {
  let tableId = routeTableId || localStorage.getItem(TABLE_ID_KEY)

  if (!tableId) {
    tableId = randomId()
    localStorage.setItem(TABLE_ID_KEY, tableId)
  }

  currentTableId.next(tableId)

  return tableId
}

export const getUserId = (): string => {
  const id = localStorage.getItem(USER_ID_KEY) || randomId()

  localStorage.setItem(USER_ID_KEY, id)

  return id
}

export const getMergedId = (): MergedId => {
  const tableId = getTableId()
  const userId = getUserId()

  return {
    id: `${tableId}-${userId}`,
    tableId,
    userId,
  }
}
