import { Clipboard } from '@angular/cdk/clipboard'
import { CommonModule } from '@angular/common'
import { Component, DestroyRef, OnInit } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'

import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms'
import { ActivatedRoute } from '@angular/router'
import { NzAvatarModule } from 'ng-zorro-antd/avatar'
import { NzButtonModule } from 'ng-zorro-antd/button'
import { NzCardModule } from 'ng-zorro-antd/card'
import { NzDividerModule } from 'ng-zorro-antd/divider'
import { NzDropDownModule } from 'ng-zorro-antd/dropdown'
import { NzFlexModule } from 'ng-zorro-antd/flex'
import { NzFormModule } from 'ng-zorro-antd/form'
import { NzIconModule } from 'ng-zorro-antd/icon'
import { NzInputModule } from 'ng-zorro-antd/input'
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal'
import { NzSpaceModule } from 'ng-zorro-antd/space'
import { NzTagModule } from 'ng-zorro-antd/tag'
import { NzToolTipModule } from 'ng-zorro-antd/tooltip'
import { NzTypographyModule } from 'ng-zorro-antd/typography'
import { NzWaterMarkModule } from 'ng-zorro-antd/water-mark'
import { CountdownEvent, CountdownModule } from 'ngx-countdown'
import { distinctUntilChanged, map, Observable } from 'rxjs'
import { environment } from '../../environments/environment'
import { Card } from '../model/card.model'
import { Countdown } from '../model/countdown.model'
import { Minute } from '../model/minute.model'
import { Table } from '../model/table.model'
import { Task } from '../model/task.model'
import { UserRole } from '../model/user-role.model'
import { User } from '../model/user.model'
import { Vote, VoteValueQuantity } from '../model/vote.model'
import { CardService } from '../services/card.service'
import { CountdownService } from '../services/countdown.service'
import { MinuteService } from '../services/minute.service'
import { OwnerService } from '../services/owner.service'
import { PlayerService } from '../services/player.service'
import { SpectatorService } from '../services/spectator.service'
import { SuggestionService } from '../services/suggestion.service'
import { TableService } from '../services/table.service'
import { TaskService } from '../services/task.service'
import { UserRoleService } from '../services/user-role.service'
import { UserService } from '../services/user.service'
import { VoteService } from '../services/vote.service'
import { enterTable } from '../utils/id'
import { sleep } from '../utils/thread'

type MobileSection = 'voting' | 'people' | 'tasks'

@Component({
  selector: 'app-table',
  standalone: true,
  imports: [
    CommonModule,
    NzDropDownModule,
    NzButtonModule,
    NzTypographyModule,
    NzFlexModule,
    NzIconModule,
    NzDividerModule,
    NzAvatarModule,
    NzSpaceModule,
    NzFormModule,
    CountdownModule,
    NzWaterMarkModule,
    NzToolTipModule,
    NzCardModule,
    NzTagModule,
    ReactiveFormsModule,
    NzInputModule,
    NzModalModule,
  ],
  templateUrl: './table.component.html',
  styleUrl: './table.component.css',
})
export class TableComponent implements OnInit {
  title = 'scrum-poker'

  env = environment
  toggleAddAnotherTask = false
  createTaskForm = new FormGroup({
    title: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
    link: new FormControl(''),
  })
  changingUserRole = false
  mobileSection: MobileSection = 'voting'
  loadingTable = false
  tableLinkCopied = false
  suggestionModalOpen = false
  createSuggestionForm = new FormGroup({
    text: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
  })

  user$: Observable<User>
  userRole$: Observable<UserRole | null>
  table$: Observable<Table | null>
  tables$: Observable<Table[]>
  owner$: Observable<User | null>
  cards$: Observable<Card[]>
  players$: Observable<User[]>
  spectators$: Observable<User[]>
  tasks$: Observable<Task[]>
  selectedTask$: Observable<Task | null>
  taskEstimationTotal$: Observable<number>
  votes$: Observable<Vote[]>
  vote$: Observable<Vote | null>
  votesEstimationTotal$: Observable<number>
  votesEstimationAverage$: Observable<number>
  voteValueQuantities$: Observable<VoteValueQuantity[]>
  countdown$: Observable<Countdown>
  countdownStarted$: Observable<boolean>
  minutes$: Observable<Minute[]>

  constructor(
    private route: ActivatedRoute,
    private userService: UserService,
    private tableService: TableService,
    private cardService: CardService,
    private taskService: TaskService,
    private ownerService: OwnerService,
    private playerService: PlayerService,
    private spectatorService: SpectatorService,
    private userRoleService: UserRoleService,
    private voteService: VoteService,
    private countdownService: CountdownService,
    private minuteService: MinuteService,
    private suggestionService: SuggestionService,
    private modalService: NzModalService,
    private clipboard: Clipboard,
    private destroyRef: DestroyRef,
  ) {
    this.user$ = this.userService.getUserObservable()
    this.cards$ = this.cardService.getCardsObservable()
    this.table$ = this.tableService.getTableObservable()
    this.tables$ = this.tableService.getTablesObservable()
    this.owner$ = this.ownerService.getOwnerObservable()
    this.tasks$ = this.taskService.getTasksObservable()
    this.selectedTask$ = this.taskService.getSelectedTaskIdObservable()
    this.taskEstimationTotal$ = this.taskService.getEstimationTotalObservable()
    this.players$ = this.playerService.getPlayersObservable()
    this.spectators$ = this.spectatorService.getSpectatorsObservable()
    this.userRole$ = this.userRoleService.getUserRoleObservable()
    this.votes$ = this.voteService.getVotesObservable()
    this.vote$ = this.voteService.getVoteObservable()
    this.votesEstimationAverage$ =
      this.voteService.getEstimationAverageObservable()
    this.votesEstimationTotal$ = this.voteService.getEstimationTotalObservable()
    this.voteValueQuantities$ =
      this.voteService.getEstimationByQuantityObservable()
    this.countdown$ = this.countdownService.getCountdownObservable()
    this.countdownStarted$ =
      this.countdownService.getCountdownStartedObservable()
    this.minutes$ = this.minuteService.getMinutesObservable()
  }

  ngOnInit(): void {
    this.userService.create()

    // Switching tables only changes the URL: the services follow the table id.
    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((routeTableId) => this.handleTableEnter(routeTableId))
  }

  private async handleTableEnter(routeTableId: string | null): Promise<void> {
    enterTable(routeTableId)

    this.mobileSection = 'voting'
    this.toggleAddAnotherTask = false
    this.loadingTable = false

    await this.tableService.create()
    this.spectatorService.create()
    this.userRoleService.create()
    // Countdown hidden for now: it loses sync when someone joins late or
    // reloads the page. Uncomment to bring it back with the template block.
    // this.countdownService.create()
  }

  async handleUsernameChange(name: string) {
    await this.userService.changeName(name.slice(0, 20))
  }

  async handleTableNameChange(name: string) {
    await this.tableService.changeName(name.slice(0, 40))
  }

  handleToggleAddAnotherTask(): void {
    this.toggleAddAnotherTask = !this.toggleAddAnotherTask
  }

  handleSaveAnotherTask(): void {
    if (this.createTaskForm.invalid) {
      return
    }

    const value = this.createTaskForm.getRawValue()

    this.taskService.save(value)

    this.createTaskForm.reset()
  }

  handleDeleteTask(id: string) {
    this.taskService.delete(id)
  }

  handleStartCountdown(minutes: number): void {
    this.countdownService.start(minutes)
  }

  handleRestartCountdown(): void {
    this.countdownService.restart()
  }

  handleStopCountdown(): void {
    this.countdownService.stop()
  }

  handleAddOneMinute(): void {
    this.countdownService.addOneMinute()
  }

  handleCountdownEvent(event: CountdownEvent): void {
    this.countdownService.handleEvent(event)
  }

  handleSelectedTask(task: Task) {
    this.taskService.select(task)
    this.mobileSection = 'voting'
  }

  handleMobileSectionChange(section: MobileSection) {
    this.mobileSection = section
  }

  handleTaskEstimationChange(id: string, value: string) {
    const estimation = Number(value)

    if (isNaN(estimation)) {
      return
    }

    this.taskService.update(id, { estimation, voted: true })
  }

  handleTaskLinkChange(id: string, link: string) {
    this.taskService.update(id, { link })
  }

  handleTaskTitleChange(id: string, title: string) {
    this.taskService.update(id, { title })
  }

  async handleVote(card: Card) {
    const exists = await this.voteService.exists()

    if (exists) {
      await this.voteService.update(card)
      return
    }

    if (!exists) {
      await this.voteService.create(card)
      return
    }
  }

  handleRevealCards() {
    this.tableService.revealCards()
  }

  async handleUserRoleChange() {
    this.changingUserRole = true
    await this.userRoleService.switchRole()
    this.changingUserRole = false
  }

  handleStartNewVoting() {
    this.tableService.startNewVoting()
  }

  async handleTableCreate() {
    this.loadingTable = true
    await this.tableService.createNew()
    this.loadingTable = false
  }

  async handleCurrentTableDelete() {
    this.loadingTable = true
    await this.tableService.deleteCurrent()
    this.loadingTable = false
  }

  async handleTableSwitch(tableId: string) {
    this.loadingTable = true
    await this.tableService.switch(tableId)
    this.loadingTable = false
  }

  async handleTableExit() {
    this.loadingTable = true
    await this.tableService.exit()
    this.loadingTable = false
  }

  async handleCopyTableLink(link: string) {
    const copied = this.clipboard.copy(link)
    if (!copied) {
      return
    }

    this.tableLinkCopied = true
    await sleep(2000)
    this.tableLinkCopied = false
  }

  handleToggleSuggestionModal() {
    this.suggestionModalOpen = !this.suggestionModalOpen
  }

  handleSendSuggestion(): void {
    if (this.createSuggestionForm.invalid) {
      return
    }

    const value = this.createSuggestionForm.getRawValue()

    this.suggestionService.save(value)

    this.createSuggestionForm.reset()

    this.modalService.success({
      nzTitle: 'Obrigado por colaborar',
      nzContent: 'Mensagem enviada com sucesso!',
      nzClosable: false,
      nzOnOk: () => {
        this.suggestionModalOpen = false
      },
    })
  }
}
