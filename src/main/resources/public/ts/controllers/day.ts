import { idiom, ng, notify, angular, trackingService, model } from 'entcore';
import { moment } from 'entcore';
import { EditTrackingEvent } from 'entcore/types/src/ts/tracking/trackingEvents';
import { Notebook } from '../model';
import { Day, Entry, Repeat, DayOfWeek } from '../model/homework';
//===Type
interface DayControllerScope {
	notebook: {
		day?: Day
		current?: Notebook
	}
	//pickedDay is moment object
	display: { background?: number, pickedDay?: any }
	newLineTitle: string;
	template: any;
	entryGetterFunc(e1: Entry): number
	createLine(): void;
	backToWeek(): void;
	isEmptyDay(): boolean;
	formatTitle(dt): string;
	backgroundDay(weekDay: number)
	viewDay(dayNb: number): void;
	deleteEntry(entry: Entry): void;
	selectedDayClass(dayNb: number): string
	showModal(entry: Entry): boolean;
	displayModal(entry: Entry): void;
	undisplayModal(): void;
	saveRepeat(entry: Entry): void;
	deleteRepeat(entry: Entry): void;
	isFormValid(entry: Entry): boolean;
	computeRecurrence(entry: Entry): number;
	getTooltip(entry: Entry): string;
	toggleFinishVisible():boolean
	toggleFinish(entry: Entry): Promise<void>;
	checkDateAndNotify(date: Date): void;
	showRemoveLightbox(homework: Entry): void;
	closeLightboxes(homework: Entry): void;
	setInputFocus(homework: Entry): void;
	isFocus(homework: Entry): boolean;
	saveModification(homework: Entry): Promise<void>;
	saveRepeatModification(homework: Entry): void;
	restoreValue(homework: Entry): Promise<void>;
	closeEditor(homework: Entry);
	modifyRecurrences(homework: Entry): Promise<void>;
	removeRecurrences(homework: Entry): void;
	toggleDaySelection(homework: Entry, day: DayOfWeek);
	isStartingDay(day: DayOfWeek): boolean;
	stop(event: Event): void;
	getTracker(entry: Entry):EditTrackingEvent;
	discardModification(homework: Entry):void;
	daysOfTheWeek: DayOfWeek[];
	options: {label: string, value: number}[];
	inputFocus: string;
	$apply: any;
}

moment.updateLocale(moment.locale(), {
	week: {
		dow: 1, // First day of week is Monday, whatever is the current locale
	}
});

//===Controller
export const dayController = ng.controller('DayController', ['$scope', ($scope: DayControllerScope) => {
	//===Public methods
	$scope.formatTitle = dt => moment(dt).format('dddd LL');
	$scope.newLineTitle = idiom.translate('homeworks.newLineTitle');
	$scope.display.background = $scope.backgroundDay(moment($scope.display.pickedDay).weekday());
	$scope.entryGetterFunc = function (e) {
		return $scope.notebook.day.entries.indexOf(e);
	}
	$scope.daysOfTheWeek = ['M', 'Tu', 'W', 'Th', 'F', 'Sa'];
	$scope.options = [
		{ label: idiom.translate("homeworks.recurrent.repeat.week.one"), value: 1 },
		{ label: idiom.translate("homeworks.recurrent.repeat.week.two"), value: 2 }
	];
	let shownModal: string;
	let trackers : {[key:string]:EditTrackingEvent}={}
	$scope.getTracker = function(entry: Entry):EditTrackingEvent{
		if(!trackers[entry._id]){
			trackers[entry._id] = trackingService.trackEdition({resourceId:entry._id,resourceUri:`/homework/${$scope.notebook.current._id}/${entry._id}`})
		}
		return trackers[entry._id];
	}
	$scope.showModal = function(entry: Entry): boolean {
		return !!entry._id && shownModal == entry._id;
	}
	let patternDays: DayOfWeek[];
	$scope.displayModal = function(entry: Entry) {
		$scope.undisplayModal();
		let today: DayOfWeek = $scope.notebook.current.getDay(new Date($scope.notebook.day.date));
		if (entry.repeatId) {
			entry.repeat = $scope.notebook.current.repeats.find(repeat => repeat.id == entry.repeatId);
			patternDays = [...entry.repeat.pattern.days];
			if (entry.repeat.pattern.days.findIndex(day => day == today) === -1) {
				entry.repeat.pattern.days.push(today);
			}
		} else {
			entry.repeat = {
				id: uuid(),
				endDate: undefined,
				_endDate: undefined,
				pattern: {
					paceSize: 1,
					days: [today]
				}
			}
			patternDays = [today];
		}
		shownModal = entry._id;
	}
	$scope.undisplayModal = function() {
		if (shownModal) {
			let entry = $scope.notebook.day.entries.find(entry => entry._id == shownModal);
			if (entry && entry.repeat) entry.repeat.pattern.days = [...patternDays];
		}
		shownModal = undefined;
	}
	$scope.toggleDaySelection = function(homework: Entry, day: DayOfWeek) {
		let index = homework.repeat.pattern.days.indexOf(day);
		if (index > -1) {
			homework.repeat.pattern.days.splice(index, 1);
		}
		else {
			homework.repeat.pattern.days.push(day);
		}
	}
	$scope.isStartingDay = function(day: DayOfWeek): boolean {
		return $scope.notebook.current.getDay(new Date($scope.notebook.day.date)) == day;
	}
	$scope.isFormValid = function(entry: Entry): boolean {
		return !!(entry.repeat && entry.repeat._endDate && checkDateisAfterToday(entry.repeat._endDate) &&
		checkDateisBeforeTodayPlusOneYear(entry.repeat._endDate)
		&& (entry.repeat.pattern.paceSize === 1 || entry.repeat.pattern.paceSize === 2) && entry.repeat.pattern.days
		&& entry.repeat.pattern.days.indexOf($scope.notebook.current.getDay(new Date($scope.notebook.day.date))) !== -1);
	}
	$scope.saveRepeatModification = function(homework: Entry) {
		if (homework.repeatId) {
			homework.lightboxes["showRecurrenceModify"] = true;
		} else {
			$scope.saveRepeat(homework);
		}
	}
	$scope.saveRepeat = function(entry: Entry) {
		let index = $scope.notebook.current.repeats.findIndex(repeat => repeat.id == entry.repeatId);
		if (index == -1) {
			$scope.notebook.current.repeats.push(entry.repeat);
		}
		entry.repeatId = entry.repeat.id;
		$scope.notebook.current.saveRepeatAndEntries(entry.repeat, $scope.notebook.day, entry).then(res => {
			notify.info('homeworks.notify.modified');
			shownModal = undefined;
		});
	}
	$scope.deleteRepeat = function(entry: Entry) {
		let index = $scope.notebook.current.repeats.findIndex(repeat => repeat.id == entry.repeatId);
		if (index != -1) {
			$scope.notebook.current.repeats.splice(index, 1);
		}
		$scope.notebook.current.removeRepeatAndEntries(entry.repeat, $scope.notebook.day, entry).then(res => {
			entry.repeat = undefined;
			entry.repeatId = undefined;
			shownModal = undefined;
		});
	}
	$scope.computeRecurrence = function(entry: Entry): number {
		if (!entry.repeat._endDate || isNaN(entry.repeat.pattern.paceSize) || entry.repeat.pattern.paceSize < 1) {
			return 0;
		}
		let now = moment($scope.notebook.day.date).startOf('day');
		let endDate = moment(entry.repeat._endDate).startOf('day');
		let recurrenceCounter = 0, cpt = 0;
		let addDay = function() {
			now.add(1, 'days');
		}
		addDay();
		while(now.isBefore(endDate)  || now.isSame(endDate, 'date')) {
			cpt++;
			if (entry.repeat.pattern.days.indexOf($scope.notebook.current.getDay(now.toDate())) !== -1 &&
                (entry.repeat.pattern.paceSize !== 2 || (Math.floor(cpt/7) % 2) !== 1)) {
					recurrenceCounter++;
			}
			addDay();
		}
		entry.ocurrencesNumber = recurrenceCounter + 1; // add one because endDate should be inclusive while isBefore method compares strictly
		return entry.ocurrencesNumber;
	}

	$scope.modifyRecurrences = function(homework: Entry): Promise<void> {
		return new Promise<void>(function(resolve, reject) {
			let notification, promise;
			switch (homework.lightboxes["recurrenceModify"]) {
				case "one":
					promise = $scope.notebook.current.saveEntry($scope.notebook.day, homework);
					notification = "homeworks.save.modification.confirm";
					break;
				case "future":
					promise = $scope.notebook.current.modifyRecurrence(homework, $scope.notebook.day.date);
					notification = "homeworks.save.modification.confirm.future";
					break;
				case "all":
					promise = $scope.notebook.current.modifyRecurrence(homework, null);
					notification = "homeworks.save.modification.confirm.all";
					break;
			}
			promise.then(res => {
				$scope.inputFocus = undefined;
				$scope.closeEditor(homework);
				$scope.closeLightboxes(homework);
				notify.info(notification);
				resolve();
			});
		});
	}

	$scope.removeRecurrences = function(homework: Entry) {
		if (!homework.repeatId) return;
		let notification, promise;
		switch (homework.lightboxes["recurrenceRemove"]) {
			case "one":
				promise = $scope.notebook.current.deleteEntry($scope.notebook.day, homework);
				notification = "homeworks.save.modification.remove";
				break;
			case "future":
				promise = $scope.notebook.current.deleteRecurrence(homework, $scope.notebook.day.date, true);
				notification = "homeworks.save.modification.remove.future";
				break;
			case "all":
				// In this case, we also remove the repeat which becomes unnecessary
				promise = $scope.notebook.current.deleteRecurrence(homework, null, true);
				promise.then(res => {
					let index = $scope.notebook.current.repeats.findIndex(repeat => repeat.id == homework.repeatId);
					if (index != -1) {
						$scope.notebook.current.repeats.splice(index, 1);
					}
					$scope.notebook.current.save(false).then(res => {
						$scope.closeEditor(homework);
						notify.info("homeworks.save.modification.remove.all");
					});
				});
				return;
		}
		promise.then(res => {
			$scope.closeEditor(homework);
			notify.info(notification);
		});
	}

	$scope.isEmptyDay = function () {
		try {
			return $scope.notebook.day.entries.length == 0;
		} catch (e) {
			//if one of them is null => empty
			return true;
		}
	}

	$scope.backToWeek = () => {
		$scope.display.background = $scope.backgroundDay(6);
		$scope.display.pickedDay = moment($scope.display.pickedDay).weekday(6);
		$scope.template.open('notebook/main', 'notebook/weekviewer');
	};

	$scope.viewDay = function (day_nb) {
		$scope.display.background = $scope.backgroundDay(day_nb);
		$scope.display.pickedDay = moment.utc($scope.display.pickedDay.utc(true)).weekday(day_nb);
		$scope.notebook.day = $scope.notebook.current.findDay($scope.display.pickedDay);
	};

	$scope.selectedDayClass = function (dayNum: number) {
		return $scope.display.pickedDay.weekday() == dayNum ? "active" : "";
	}

	$scope.deleteEntry = function (entry) {
		$scope.notebook.current.deleteEntry($scope.notebook.day, entry)
			.then(res => {
				notify.info('homeworks.save.modification.remove');
			});
	}

	$scope.createLine = () => {
		if (!$scope.notebook.day) {
			$scope.notebook.day = $scope.notebook.current.addDay($scope.display.pickedDay);
		} else {
			$scope.notebook.day.entries.push({
				title: "",
				value: "",
				isnew: true,
				_id: uuid(),
				lightboxes: {},
				originalTitle: "",
				originalValue: ""
			});
		}
	};

	$scope.showRemoveLightbox = function(homework: Entry) {
		if (homework.repeatId) {
			homework.lightboxes["recurrenceRemove"] = "one";
			homework.lightboxes["showRecurrenceRemoveChoice"] = true;
		} else {
			homework.lightboxes["showConfirmRemove"] = true;
		}
	}

	$scope.closeLightboxes = (homework: Entry) => {
		homework.lightboxes = {};
	}

	$scope.setInputFocus = function(homework: Entry) {
		$scope.inputFocus = homework._id;
	}

	$scope.discardModification = function(homework: Entry){
		homework.lightboxes.showConfirmRestore = true;
		setTimeout(() => $scope.$apply());
	}

	$scope.isFocus = function(homework: Entry): boolean {
		return $(`#e-${homework._id}`).hasClass("focus") || $scope.inputFocus == homework._id;
	}

	$scope.saveModification = function(homework: Entry): Promise<void> {
		return new Promise<void>(function(resolve, reject) {
			const tracker = $scope.getTracker(homework);
			tracker.onStop();
			$scope.notebook.current.saveEntry($scope.notebook.day, homework)
				.then(res => {
					notify.info('homeworks.save.modification.confirm');
					$scope.closeEditor(homework);
					$scope.inputFocus = undefined;
					resolve();
					tracker.onFinish(true);
				}).catch(e=>{
					tracker.onFinish(false);
				});
		});
	}

	$scope.restoreValue = function(homework: Entry): Promise<void> {
		return new Promise<void>(function(resolve, reject) {
			$scope.closeEditor(homework);
			$scope.closeLightboxes(homework);
			homework.value = homework.originalValue;
			homework.title = homework.originalTitle;
			$scope.inputFocus = undefined;
			// We need to use this customUpdateTrigger because if not the $viewValue of editor ng-model
			// won't update in time for the input-guard to detect it as not having changed
			$(`#e-${homework._id}`).triggerHandler("customUpdateTrigger");
			resolve();
			$scope.getTracker(homework).onCancel();
		});
	}

	$scope.closeEditor = function(homework: Entry) {
		$("body").trigger('mousedown', {restrict: `e-${homework._id}`});
	}

	$scope.getTooltip = function(entry: Entry): string {
		let repeat = $scope.notebook.current.repeats.find(repeat => repeat.id == entry.repeatId);
		let translate = idiom.translate('homeworks.reccurent.consultation').replace('{{endDate}}', moment(repeat.endDate).format('DD/MM/YYYY'));
		let frequency = idiom.translate(`homeworks.reccurent.consultation.week.${repeat.pattern.paceSize == 1 ? 'one' : 'multiple'}`);
		frequency = frequency.replace('{{number}}', `${repeat.pattern.paceSize}`);
		return translate.replace('{{frequency}}', frequency);
	}
	$scope.toggleFinishVisible=function(){
		// only student or relative can see it
		const isStudent = model.me.profiles.indexOf('Student') > -1
		const isRelative = model.me.profiles.indexOf('Relative') > -1
		if(!isStudent && !isRelative){
			return false
		}
		// only readonly right can check
		const myRights = $scope.notebook.current?.rights?.myRights
		if(myRights?.contrib){
			return false
		}
		return true
	}
	// avoid running twice
	const pending : Record<string, boolean>= {}
	$scope.toggleFinish = async function(entry: Entry){
		if(!$scope.toggleFinishVisible() || pending[entry._id]){
			return
		}
		const tracker = $scope.getTracker(entry);
		try{
			pending[entry._id] = true
			tracker.onStop();
			const finished = !entry.finished
			await $scope.notebook.current.updateEntryStatus(entry, finished)
			entry.finished = finished
			notify.info('homeworks.save.success');
			$scope.closeEditor(entry); 
			tracker.onFinish(true);
		}catch(e){
			tracker.onFinish(false);
		}finally{
			pending[entry._id] = false
		}
	}
	$scope.stop = function(event: Event) {
		event.stopImmediatePropagation();
	}

	let lastDate: Date; // Little hack to prevent weird behavior
	$scope.checkDateAndNotify = function(date: Date): void {
		if (!checkDateisAfterToday(date) && lastDate != date) {
			notify.error('homeworks.recurrent.date.error');
		}
		lastDate = date;
	}

	function uuid() {
		return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
			var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
			return v.toString(16);
		});
	}

	function checkDateisBefore(date1: Date, date2: Date): boolean {
		let startDate = moment(date1).startOf('day');
		let endDate = moment(date2).startOf('day');
		return startDate.isBefore(endDate);
	}

	function checkDateisAfterToday(date: Date): boolean {
		return checkDateisBefore(new Date(), date);
	}

	function checkDateisBeforeTodayPlusOneYear(date: Date): boolean {
		var todayPlusOneYear = new Date();
		todayPlusOneYear.setFullYear(todayPlusOneYear.getFullYear() + 1);
		return checkDateisBefore(date, todayPlusOneYear);
	}

	$(document).on('click', (e) => {
		if (shownModal && $(e.target).closest('#modal').length == 0) {
			$scope.undisplayModal();
			setTimeout(() => $scope.$apply());
		}
	});

}]);