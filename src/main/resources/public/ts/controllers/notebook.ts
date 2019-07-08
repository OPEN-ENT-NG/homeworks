import { ng, template } from 'entcore';
import { moment } from 'entcore';

export let notebookController = ng.controller('NotebookController', ['$scope', ($scope) => {
	template.open('notebook/main', 'notebook/weekviewer');
	template.open('notebook/main', 'notebook/weekviewer');
	const capitalize = (s) => {
		if (typeof s !== 'string') return ''
		return s.charAt(0).toUpperCase() + s.slice(1)
	}

	$scope.formatInfos = dt => moment(dt).format("dddd LL");
	$scope.formatDate = dt => moment(dt).format('ddd D');
	$scope.formatLongDate = dt => capitalize(moment(dt).format("dddd D MMMM"));
	$scope.translateWeekDay = day_nb => {
		let day = moment.weekdays(false,day_nb+1); //Iso weeks begin on Sunday so I added one to the index
		return day.toLowerCase().endsWith("-feira") ? day.split("-")[0] : day; //Shorten portugueses days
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
