import { Injectable } from '@angular/core'
import { Observable, of, switchMap } from 'rxjs'
import { Owner } from '../model/owner.model'
import { Table } from '../model/table.model'
import { User } from '../model/user.model'
import { getTableId, getUserId, tableId$ } from '../utils/id'
import { FirestoreService } from './firestore.service'

@Injectable({
  providedIn: 'root',
})
export class OwnerService {
  constructor(private firestoreService: FirestoreService) {}
  async create(): Promise<void> {
    const tableId = getTableId()

    const exists = await this.firestoreService.exists('owners', tableId)
    if (exists) {
      return
    }

    const owner: Owner = {
      tableId,
      userId: getUserId(),
    }

    this.firestoreService.save('owners', tableId, owner)
  }

  async createByTableId(tableId: string): Promise<void> {
    const exists = await this.firestoreService.exists('owners', tableId)
    if (exists) {
      return
    }

    const owner: Owner = {
      tableId,
      userId: getUserId(),
    }

    await this.firestoreService.save('owners', tableId, owner)
  }

  // The owner comes from the table itself: some tables lost their `owners`
  // document when the page reloaded before the write finished.
  getOwnerObservable(): Observable<User | null> {
    return tableId$.pipe(
      switchMap((tableId) =>
        this.firestoreService.getDocumentOrNullObservable<Table>(
          'tables',
          tableId,
        ),
      ),
      switchMap((table) =>
        table
          ? this.firestoreService.getDocumentOrNullObservable<User>(
              'users',
              table.ownerId,
            )
          : of(null),
      ),
    )
  }
}
