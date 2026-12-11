import { Injectable } from '@angular/core'
import { orderBy, where } from '@angular/fire/firestore'
import { Router } from '@angular/router'
import { Observable, switchMap } from 'rxjs'
import { environment } from '../../environments/environment'
import { Table } from '../model/table.model'
import { TABLE_ID_KEY } from '../utils/constant'
import { getCurrentDate } from '../utils/date'
import {
  getMergedId,
  getTableId,
  getUserId,
  randomId,
  tableId$,
} from '../utils/id'
import { FirestoreService } from './firestore.service'
import { OwnerService } from './owner.service'

@Injectable({
  providedIn: 'root',
})
export class TableService {
  constructor(
    private firestoreService: FirestoreService,
    private ownerService: OwnerService,
    private router: Router,
  ) {}

  private async open(tableId: string): Promise<void> {
    await this.router.navigateByUrl(`${environment.tablesEndpoint}/${tableId}`)
  }

  // Removes the current user from the table on screen before opening another.
  private async leaveCurrent(): Promise<void> {
    const { id } = getMergedId()

    await Promise.all([
      this.firestoreService.delete('votes', id),
      this.firestoreService.delete('players', id),
      this.firestoreService.delete('spectators', id),
      this.firestoreService.delete('userRoles', id),
    ])
  }

  async create(): Promise<void> {
    const id = getTableId()
    const code = id.split('-')[0].substring(0, 4)

    const exists = await this.firestoreService.exists('tables', id)

    if (exists) {
      return
    }

    const now = getCurrentDate()

    const table: Table = {
      id,
      open: true,
      cardsRevealed: false,
      ownerId: getUserId(),
      name: `Mesa ${code}`,
      createdAt: now,
      updatedAt: now,
    }

    this.firestoreService.save('tables', id, table)

    localStorage.setItem(TABLE_ID_KEY, id)

    this.ownerService.create()
  }

  async createNew(): Promise<void> {
    const id = randomId()
    const code = id.split('-')[0].substring(0, 4)
    const now = getCurrentDate()

    const table: Table = {
      id,
      open: true,
      cardsRevealed: false,
      ownerId: getUserId(),
      name: `Mesa ${code}`,
      createdAt: now,
      updatedAt: now,
    }

    await this.firestoreService.save('tables', id, table)
    await this.ownerService.createByTableId(id)

    await this.leaveCurrent()

    localStorage.setItem(TABLE_ID_KEY, id)

    await this.open(id)
  }

  getTableObservable(): Observable<Table | null> {
    return tableId$.pipe(
      switchMap((tableId) =>
        this.firestoreService.getDocumentOrNullObservable<Table>(
          'tables',
          tableId,
        ),
      ),
    )
  }

  getTablesObservable(): Observable<Table[]> {
    return tableId$.pipe(
      switchMap((tableId) =>
        this.firestoreService.getCollecitonObservable<Table>(
          'tables',
          where('id', '!=', tableId),
          where('ownerId', '==', getUserId()),
          orderBy('createdAt', 'desc'),
        ),
      ),
    )
  }

  changeName(name: string): void {
    this.firestoreService.update('tables', getTableId(), {
      name,
    })
  }

  revealCards(): void {
    this.firestoreService.update('tables', getTableId(), {
      cardsRevealed: true,
    })
  }

  startNewVoting(): void {
    const tableId = getTableId()

    this.firestoreService.update('tables', tableId, {
      cardsRevealed: false,
    })

    this.firestoreService.deleteByTableId('votes', tableId)
  }

  async switch(tableId: string): Promise<void> {
    await this.leaveCurrent()

    localStorage.setItem(TABLE_ID_KEY, tableId)

    await this.open(tableId)
  }

  // Back to the last table of the user's own, or a new one.
  async exit(): Promise<void> {
    await this.leaveCurrent()

    const tableId = localStorage.getItem(TABLE_ID_KEY)
    const ownTableId = tableId && tableId !== getTableId() ? tableId : null

    if (!ownTableId) {
      await this.createNew()
      return
    }

    await this.open(ownTableId)
  }

  async deleteCurrent(): Promise<void> {
    const tableId = getTableId()

    const tables = await this.firestoreService.getDocuments<Table>(
      'tables',
      where('id', '!=', tableId),
      where('ownerId', '==', getUserId()),
      orderBy('createdAt', 'desc'),
    )

    const nextTableId = tables[0].id

    localStorage.setItem(TABLE_ID_KEY, nextTableId)

    await this.firestoreService.delete('tables', tableId)
    await this.firestoreService.delete('countdowns', tableId)
    await this.firestoreService.deleteByTableId('owners', tableId)
    await this.firestoreService.deleteByTableId('spectators', tableId)
    await this.firestoreService.deleteByTableId('players', tableId)
    await this.firestoreService.deleteByTableId('userRoles', tableId)
    await this.firestoreService.deleteByTableId('tasks', tableId)
    await this.firestoreService.deleteByTableId('votes', tableId)
    await this.firestoreService.delete('selectedTasks', tableId)

    await this.open(nextTableId)
  }
}
