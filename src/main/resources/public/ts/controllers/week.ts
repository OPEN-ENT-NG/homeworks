import { ng } from 'entcore';
import { moment } from 'entcore';
import { Notebook } from '../model';
import { Day, Entry } from '../model/homework';

//===Types
type HomeWorkType = { date: any, title: string, value: string };
type HomeWorkByDateArrayType = { date: number, entries: Array<HomeWorkType> };
type HomeWorkBySubjectType = { [key: string]: Array<HomeWorkType> };
type HomeWorkBySubjectArrayType = { subject: string, homeworks: Array<HomeWorkType> };
type HomeWorkByDateAndSubjectArrayType = { date: number, homeworks: Array<HomeWorkBySubjectArrayType> };

let BOOLEAN_MODAL = false;
const TEST_ELEVE_VALUE = [{
	lastName: "Test1",
	firstName: "Ouioui",
	homeworkDo: true
}, {
	lastName: "Test2",
	firstName: "NonNon",
	homeworkDo: true
}, {
	lastName: "Test3",
	firstName: "Ouioui",
	homeworkDo: true
}, {
	lastName: "Test4",
	firstName: "NonNon",
	homeworkDo: true
}, {
	lastName: "Test5",
	firstName: "NonNon",
	homeworkDo: false
}, {
	lastName: "Test6",
	firstName: "Ouioui",
	homeworkDo: true
}];

interface WeekControllerScope {
	notebook: {
		day?: Day
		current?: Notebook
	}
	display: {
		background?: string,
		pickedDay?: any,//moment object
		pickedDayOfWeek?: any//moment object
	}
	template: any;
	testArray: any;
	ligthBox: boolean;
	showLightbox(): void;
	badgeColorAllStudents(): string;
	undisplayModal();
	showModal(entry: Entry): boolean;
	countHomeworkValid(): number;
	countObject(array): number;
	homeworkDoClass(value: boolean): string;
	homeworkDoIcon(value: boolean): string;
	viewDay(dayNb: number): void;
	nextWeek(): void;
	previousWeek(): void;
	selectedWeekClass(): string
	isEmptyWeek(): boolean
	shouldDisplayDate(index: number): boolean
	filterHomeworks(item: any): boolean
	getFormattedFirstOfWeek(date: any): string
	getFormattedLastOfWeek(date: any): string
	shouldDisplaySubject(index: number, entries: Array<{ title: string }>): boolean
	classForDate(home: HomeWorkByDateAndSubjectArrayType): string
	getHomeworksByWeek(): HomeWorkByDateAndSubjectArrayType[]
	onPickedDayChanges(): void;
	$apply: any
}
//===Controller
export let weekController = ng.controller('WeekController', ['$scope', ($scope: WeekControllerScope) => {
	let _cache: Array<HomeWorkByDateArrayType> = null;
	let _cacheSorted: Array<HomeWorkByDateAndSubjectArrayType> = null;
	$scope.testArray = TEST_ELEVE_VALUE;
	//===Private methods
	const resetCache = () => {
		_cache = null;
		_cacheSorted = null;
	}
	let shownModal: string;
	const getFilteredHomeworks = () => {
		if (_cache == null) {
			_cache = ($scope.notebook.current.data as any[]).filter(item => $scope.filterHomeworks(item)).sort((item1, item2) => {
				return item1.date.localeCompare(item2.date);
			});
		}
		return _cache;
	}
	const getFilteredHomeworksByDateAndSubject = (reverseSort:boolean) => {
		if (_cacheSorted != null) return _cacheSorted;
		const homeworksByDate = getFilteredHomeworks();
		let homeWorkByDateAndSubject: HomeWorkByDateAndSubjectArrayType[] = [];
		for (let da of homeworksByDate) {
			let subjects: string[] = [];
			let homeWorkBySubject: HomeWorkBySubjectType = {};
			for (let ho of da.entries) {
				if (subjects.indexOf(ho.title) == -1) {
					subjects.push(ho.title);
					homeWorkBySubject[ho.title] = [];
				}
				homeWorkBySubject[ho.title].push(ho);
			}
			//keep natural sort for subject (dont sort alpha)
			//subjects = subjects.sort();
			if (reverseSort) {
				subjects = subjects.reverse();
			}
			//
			const homeworksSorted: HomeWorkBySubjectArrayType[] = [];
			for (let subject of subjects) {
				const homeworks = homeWorkBySubject[subject];
				homeworksSorted.push({
					subject,
					homeworks: reverseSort ? homeworks.reverse() : homeworks
				})
			}
			//
			homeWorkByDateAndSubject.push({
				date: da.date,
				homeworks: homeworksSorted
			})
		}
		_cacheSorted = homeWorkByDateAndSubject;
		return _cacheSorted;
	}
	//=== Public methods
	$scope.onPickedDayChanges = function () {
		resetCache();
		$scope.$apply();
	}
	$scope.getFormattedFirstOfWeek = dt => moment(dt).startOf('week').format('Do MMMM');
	$scope.getFormattedLastOfWeek = dt => moment(dt).endOf('week').format('Do MMMM');

	$scope.display.background = "white";

	$scope.previousWeek = function () {
		resetCache();
		$scope.display.pickedDayOfWeek = moment($scope.display.pickedDayOfWeek).startOf('week').weekday(-7);
	};

	$scope.nextWeek = function () {
		resetCache();
		$scope.display.pickedDayOfWeek = moment($scope.display.pickedDayOfWeek).startOf('week').weekday(7);
	};

	$scope.getHomeworksByWeek = function () {
		//#25115 keep natural sort
		return getFilteredHomeworksByDateAndSubject(false);
	}

	$scope.filterHomeworks = function (item) {
		return item.entries.length > 0 &&
			moment(item.date) >= moment($scope.display.pickedDayOfWeek).startOf('week') &&
			moment(item.date) <= moment($scope.display.pickedDayOfWeek).endOf('week');
	};

	const daynames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
	$scope.classForDate = function (homeworks) {
		const dayOfWeek = moment(homeworks.date).day();
		return daynames[dayOfWeek];
	}

	$scope.shouldDisplayDate = function (index: number) {
		if (index == 0) return true;
		return false;
	}

	$scope.shouldDisplaySubject = function (index: number, entries: Array<{ title: string }>) {
		if (index == 0) return true;
		if (entries[index - 1].title != entries[index].title) return true;
		return false;
	}

	$scope.isEmptyWeek = function () {
		try {
			const filtered = getFilteredHomeworks();
			return filtered.length == 0;
		} catch (e) {
			return true;
		}
	}

	$scope.selectedWeekClass = () => {
		return $scope.display.pickedDay.weekday() == 6 ? "active" : "";
	}

	$scope.showLightbox = function() {
		BOOLEAN_MODAL = !BOOLEAN_MODAL;
		$scope.ligthBox = BOOLEAN_MODAL;
		console.log($scope.ligthBox);
	}

	$scope.countObject = function(array): number {
		var result = 0;
  		for(var prop in array) {
    		if ($scope.testArray.hasOwnProperty(prop)) {
      			result++;
    		}
  		}
  		return result;
	}

	$scope.countHomeworkValid = function(): number {
		var homeworkDo = $scope.testArray.filter((item => item.homeworkDo == true));
		return $scope.countObject(homeworkDo); 
	}

	$scope.homeworkDoIcon = function (value: boolean): string {
		return value ? "validated-icon" : "refused-icon";
	}

	$scope.homeworkDoClass = function (value: boolean): string {
		return value ? "borderGreen" : "borderRed";
	}

	$scope.badgeColorAllStudents = function (): string {
		var nbStudentHomeworkDo = $scope.countHomeworkValid();
		var nbStudents = $scope.countObject($scope.testArray);
		return nbStudentHomeworkDo == nbStudents ? "borderGreen" : "borderRed";
	}

	$scope.viewDay = function (day_nb) {
		$scope.display.pickedDay = moment($scope.display.pickedDayOfWeek).startOf('day').weekday(day_nb);

		const notebook = $scope.notebook.current as Notebook;
		console.log($scope.notebook);
		$scope.notebook.day = notebook.findDay($scope.display.pickedDay);
		if (notebook.myRights.contrib) {
			$scope.template.open('notebook/main', 'notebook/dayeditor');
		}
		else {
			$scope.template.open('notebook/main', 'notebook/dayviewer');
		}
	};
}])