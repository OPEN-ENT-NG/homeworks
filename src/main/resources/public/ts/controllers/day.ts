import { idiom, ng } from 'entcore';
import { moment } from 'entcore';
import { Notebook } from '../model';
import { Day, Entry } from '../model/homework';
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
	saveChanges(): void;
	createLine(): void;
	backToWeek(): void;
	isEmptyDay(): boolean;
	formatTitle(dt): string;
	backgroundDay(weekDay: number)
	viewDay(dayNb: number): void;
	deleteLine(index: number): void;
	deleteEntry(entry: Entry): void;
	onBlurTitle(event: any);
	selectedDayClass(dayNb: number): string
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
	$scope.isEmptyDay = function () {
		try {
			return $scope.notebook.day.entries.length == 0;
		} catch (e) {
			//if one of them is null => empty
			return true;
		}
	}

	$scope.viewDay = async function (day_nb) {
		if ($scope.notebook.current.myRights.contrib) await $scope.saveChanges();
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

	$scope.deleteEntry = function (entry) {
		const notebook: Notebook = $scope.notebook.current;
		notebook.deleteEntry($scope.notebook.day, entry);
	}
	$scope.onBlurTitle = function (event) {
		$scope.saveChanges();
		try {
			event.target.setSelectionRange(0, 0);
		} catch (e) {

		}
	}
	$scope.createLine = () => {
		if (!$scope.notebook.day) {
			$scope.notebook.day = $scope.notebook.current.addDay($scope.display.pickedDay);
		} else {
			$scope.notebook.day.entries.push({
				title: "",
				value: "",
				isnew: true
			});
		}
	};

	$scope.saveChanges = async () => {
		if ($scope.notebook.day && $scope.notebook.day.entries.length > 0)
			await $scope.notebook.current.saveEntries($scope.notebook.day);
		else return;
	};

	// For Ipads, close editor on touching aside
	$(document).on('click', (e) => {
		if (e.target.contains(document.getElementsByTagName('editor')[0])) {
			e.stopImmediatePropagation();
			e.preventDefault();
			console.log('Closing editor');
			$('editor > .close-focus').trigger('click');
		}
	});
}]);