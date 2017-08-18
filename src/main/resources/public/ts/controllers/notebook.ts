import { ng, template } from 'entcore';
import { moment } from 'entcore/libs/moment/moment';

export let notebookController = ng.controller('NotebookController', ['$scope', ($scope) => {
	template.open('notebook/main', 'notebook/weekviewer');
	template.open('notebook/main', 'notebook/weekviewer');

	$scope.formatInfos = dt => moment(dt).format("dddd LL");
	$scope.formatDate = dt => moment(dt).format('ddd D');
	$scope.translateWeekDay = day_nb => {
		let day = moment($scope.pickedDayOfWeek).startOf('week').weekday(day_nb).format('dddd');
		return day.endsWith("-Feira") ? day.split("-")[0] : day; //Shorten portugueses days
	}
	    
	$scope.display.background = "white";

	$scope.backgroundDay = function(day_nb){
		switch(day_nb){
			case 0: return "backgroundMonday"
			case 1: return "backgroundTuesday"
			case 2: return "backgroundWednesday"
			case 3: return "backgroundThursday"
			case 4: return "backgroundFriday"
			case 5: return "backgroundSaturday"
		}
	};
}]);