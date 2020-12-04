import { idiom, ng, notify, angular } from 'entcore';
import { moment } from 'entcore';
import { Notebook } from '../model';
import { Day, Entry, Repeat } from '../model/homework';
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
	saveChanges(entry: Entry): void;
	createLine(): void;
	backToWeek(): void;
	isEmptyDay(): boolean;
	formatTitle(dt): string;
	backgroundDay(weekDay: number)
	viewDay(dayNb: number): void;
	deleteLine(index: number): void;
	deleteEntry(entry: Entry): void;
	selectedDayClass(dayNb: number): string
	showModal(entry: Entry): boolean;
	displayModal(show: boolean, entry: Entry): void;
	initRepeat(entry: Entry): void;
	saveRepeat(entry: Entry): void;
	deleteRepeat(entry: Entry): void;
	isFormValid(entry: Entry): boolean;
	computeRecurrence(entry: Entry): number;
	getTooltip(entry: Entry): string;
	checkDateAndNotify(date: Date): void;
	showRemoveLightbox(homework: Entry): void;
	closeLightboxes(homework: Entry): void;
	setInputFocus(homework: Entry): void;
	isFocus(homework: Entry): boolean;
	saveModification(homework: Entry): Promise<void>;
	restoreValue(homework: Entry): void;
	closeEditor(homework: Entry);
	modifyRecurrences(homework: Entry): Promise<void>;
	removeRecurrences(homework: Entry): void;
	inputFocus: string;
	$apply: any;
	$root: any;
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
	let shownModal: string;
	$scope.showModal = function(entry: Entry): boolean {
		return !!entry._id && shownModal == entry._id;
	}
	$scope.displayModal = function(show: boolean, entry: Entry) {
		if (show) {
			$scope.initRepeat(entry);
		}
		shownModal = show ? entry._id : undefined;
	}
	$scope.initRepeat = function(entry: Entry) {
		if (entry.repeatId) {
			entry.repeat = $scope.notebook.current.repeats.find(repeat => repeat.id == entry.repeatId);
		} else {
			entry.repeat = {
				id: uuid(),
				endDate: undefined,
				_endDate: undefined,
				pattern: {
					pace: "day",
					paceSize: 1,
					alldays: false,
					days: []
				}
			}
		}
	}
	$scope.isFormValid = function(entry: Entry): boolean {
		return !!(entry.repeat && entry.repeat._endDate && checkDateisAfterToday(entry.repeat._endDate) &&
		checkDateisBeforeTodayPlusOneYear(entry.repeat._endDate) &&
		entry.repeat.pattern.pace && entry.repeat.pattern.paceSize && /^[0-9]+/.test(`${entry.repeat.pattern.paceSize}`) &&
		((entry.repeat.pattern.pace == "day" && entry.ocurrencesNumber <= 365) ||
		(entry.repeat.pattern.pace == "week" && entry.ocurrencesNumber <= 52) ||
		(entry.repeat.pattern.pace == "month" && entry.ocurrencesNumber <= 12)));
	}
	$scope.saveRepeat = async function(entry: Entry) {
		let index = $scope.notebook.current.repeats.findIndex(repeat => repeat.id == entry.repeatId);
		if (index == -1) {
			$scope.notebook.current.repeats.push(entry.repeat);
		}
		entry.repeatId = entry.repeat.id;
		await $scope.notebook.current.createRecurrence($scope.notebook.day, entry);
		$scope.notebook.current.save();
		shownModal = undefined;
		safeApply();
	}
	$scope.deleteRepeat = async function(entry: Entry) {
		let index = $scope.notebook.current.repeats.findIndex(repeat => repeat.id == entry.repeatId);
		if (index != -1) {
			$scope.notebook.current.repeats.splice(index, 1);
		}
		await $scope.notebook.current.deleteRecurrence(entry, null);
		entry.repeatId = undefined;
		$scope.notebook.current.save();
		entry.repeat = undefined;
		shownModal = undefined;
	}
	$scope.computeRecurrence = function(entry: Entry): number {
		if (!entry.repeat._endDate || isNaN(entry.repeat.pattern.paceSize) || entry.repeat.pattern.paceSize < 1) {
			return 0;
		}
		let now = moment($scope.notebook.day.date).startOf('day');
		let endDate = moment(entry.repeat._endDate).startOf('day');
		let counter = 0;
		let paceSize = entry.repeat.pattern.paceSize;
		let addPace = function() {
			switch(entry.repeat.pattern.pace) {
				case "day": now.add(paceSize, 'days'); break;
				case "week": now.add(paceSize, 'weeks'); break;
				case "month": now.add(paceSize, 'months'); break;
			}
		}
		addPace();
		while(now.isBefore(endDate)  || now.isSame(endDate, 'date')) {
			counter++;
			addPace();
		}
		entry.ocurrencesNumber = counter + 1; // add one because endDate should be inclusive while isBefore method compares strictly
		return entry.ocurrencesNumber;
	}

	$scope.modifyRecurrences = async function(homework: Entry): Promise<void> {
		return new Promise<void>(async function(resolve, reject) {
			let notification;
			switch (homework.lightboxes["recurrenceModify"]) {
				case "one":
					await $scope.notebook.current.saveEntry($scope.notebook.day, homework);
					notification = "homeworks.save.modification.confirm";
					break;
				case "future":
					await $scope.notebook.current.modifyRecurrence(homework, $scope.notebook.day.date);
					notification = "homeworks.save.modification.confirm.future";
					break;
				case "all":
					await $scope.notebook.current.modifyRecurrence(homework, null);
					notification = "homeworks.save.modification.confirm.all";
					break;
			}
			$scope.closeEditor(homework);
			notify.info(notification);
			safeApply();
			resolve();
		});
	}

	$scope.removeRecurrences = async function(homework: Entry) {
		if (!homework.repeatId) return;
		let notification;
		switch (homework.lightboxes["recurrenceRemove"]) {
			case "one":
				await $scope.notebook.current.deleteEntry($scope.notebook.day, homework);
				notification = "homeworks.save.modification.remove";
				break;
			case "future":
				await $scope.notebook.current.deleteRecurrence(homework, $scope.notebook.day.date, true);
				notification = "homeworks.save.modification.remove.future";
				break;
			case "all":
				await $scope.notebook.current.deleteRecurrence(homework, null, true);
				notification = "homeworks.save.modification.remove.all";
				break;
		}
		$scope.closeEditor(homework);
		notify.info(notification);
		safeApply();
	}

	$scope.isEmptyDay = function () {
		try {
			return $scope.notebook.day.entries.length == 0;
		} catch (e) {
			//if one of them is null => empty
			return true;
		}
	}

	$scope.viewDay = async function (day_nb) {
		$scope.display.background = $scope.backgroundDay(day_nb);
		$scope.display.pickedDay = moment($scope.display.pickedDay).weekday(day_nb);
		$scope.notebook.day = $scope.notebook.current.findDay($scope.display.pickedDay);
	};

	$scope.selectedDayClass = function (dayNum: number) {
		return $scope.display.pickedDay.weekday() == dayNum ? "active" : "";
	}

	$scope.backToWeek = () => {
		$scope.template.open('notebook/main', 'notebook/weekviewer');
	};

	$scope.deleteLine = async (index) => {
		const notebook: Notebook = $scope.notebook.current;
		notebook.deleteLine($scope.notebook.day, index);
	};

	$scope.deleteEntry = async function (entry) {
		const notebook: Notebook = $scope.notebook.current;
		await notebook.deleteEntry($scope.notebook.day, entry);
		safeApply();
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
				lightboxes: {}
			});
		}
	};

	$scope.saveChanges = async (entry: Entry) => {
		await $scope.notebook.current.saveEntry($scope.notebook.day, entry);
		notify.info('homeworks.save.modification.confirm');
		safeApply();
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

	$scope.isFocus = function(homework: Entry): boolean {
		return $(`#e-${homework._id}`).hasClass("focus") || $scope.inputFocus == homework._id;
	}

	$scope.saveModification = function(homework: Entry): Promise<void> {
		return new Promise<void>(async function(resolve, reject) {
			$scope.inputFocus = undefined;
			if (homework.repeatId) {
				homework.lightboxes["recurrenceModify"] = "one";
				homework.lightboxes["showRecurrenceChoice"] = true;
				safeApply();
			} else {
				await $scope.saveChanges(homework);
				$scope.closeEditor(homework);
				resolve();
			}
		});
	}

	$scope.restoreValue = function(homework: Entry) {
		$scope.closeEditor(homework);
		homework.value = homework.originalValue;
		homework.title = homework.originalTitle;
		$scope.inputFocus = undefined;
	}

	$scope.closeEditor = function(homework: Entry) {
		$("body").trigger('mousedown', {restrict: `e-${homework._id}`});
	}

	$scope.getTooltip = function(entry: Entry): string {
		let repeat = $scope.notebook.current.repeats.find(repeat => repeat.id == entry.repeatId);
		let translate = idiom.translate('homeworks.reccurent.consultation').replace('{{endDate}}', moment(repeat.endDate).format('DD/MM/YYYY'));
		let frequency = idiom.translate(`homeworks.reccurent.consultation.${repeat.pattern.pace}.${repeat.pattern.paceSize == 1 ? 'one' : 'multiple'}`);
		frequency = frequency.replace('{{number}}', `${repeat.pattern.paceSize}`);
		return translate.replace('{{frequency}}', frequency);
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

	function safeApply(fn?) {
        try {
            const phase = $scope.$root && $scope.$root.$$phase;
            if (phase == '$apply' || phase == '$digest') {
                if (fn && (typeof (fn) === 'function')) {
                    fn();
                }
            } else {
                $scope.$apply(fn);
            }
        } catch (e) { }
    };
}]);