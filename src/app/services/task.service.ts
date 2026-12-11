import { Injectable } from '@angular/core'
import { orderBy, where } from '@angular/fire/firestore'
import { map, Observable, of, switchMap } from 'rxjs'
import { NewTask, SelectedTask, Task } from '../model/task.model'
import { getCurrentDate } from '../utils/date'
import { getTableId, randomId, tableId$ } from '../utils/id'
import { FirestoreService } from './firestore.service'

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  constructor(private firestoreService: FirestoreService) {}

  getTasksObservable(): Observable<Task[]> {
    return tableId$.pipe(
      switchMap((tableId) =>
        this.firestoreService.getCollecitonObservable<Task>(
          'tasks',
          where('tableId', '==', tableId),
          orderBy('createdAt', 'desc'),
        ),
      ),
    )
  }

  getEstimationTotalObservable(): Observable<number> {
    return this.getTasksObservable().pipe(
      map((task) =>
        task.map((t) => t.estimation).reduce((prev, curr) => prev + curr, 0),
      ),
    )
  }

  getSelectedTaskIdObservable(): Observable<Task | null> {
    return tableId$.pipe(
      switchMap((tableId) =>
        this.firestoreService.getDocumentOrNullObservable<SelectedTask>(
          'selectedTasks',
          tableId,
        ),
      ),
      switchMap((selectedTask) =>
        selectedTask
          ? this.firestoreService.getDocumentOrNullObservable<Task>(
              'tasks',
              selectedTask.id,
            )
          : of(null),
      ),
    )
  }

  save({ title, link }: NewTask): void {
    const id = randomId()
    const now = getCurrentDate()

    const task: Task = {
      id,
      tableId: getTableId(),
      // Firestore refuses undefined fields: without a link, there's no field.
      ...(link && { link }),
      title,
      estimation: 0,
      voted: false,
      createdAt: now,
      updatedAt: now,
    }

    this.firestoreService.save('tasks', id, task)
  }

  select(task: Task): void {
    this.firestoreService.save('selectedTasks', getTableId(), task)
  }

  async delete(id: string): Promise<void> {
    this.firestoreService.delete('tasks', id)

    const tableId = getTableId()

    const snapshot =
      await this.firestoreService.getDocumentSnapshot<SelectedTask>(
        'selectedTasks',
        tableId,
      )

    if (!snapshot.exists()) {
      return
    }

    const isSelectedTask = snapshot.data().id === id
    if (!isSelectedTask) {
      return
    }

    this.firestoreService.delete('selectedTasks', tableId)
  }

  update(id: string, task: Partial<Task>): void {
    this.firestoreService.update('tasks', id, task)
  }
}
