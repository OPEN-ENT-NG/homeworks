import { $, appPrefix, ng } from 'entcore';
export const scrollEntry = ng.directive('scrollEntry', [
    '$parse',
    function ($parse) {
        return {
            'restrict': 'A',
            scope: {
                scrollEntry: '='
            },
            'link': function (scope, element, attrs) {
                function checkIfInView(element){
                    const offset = element.offset().top - $(window).scrollTop();
                    if(offset > window.innerHeight){
                        // Not in view so scroll to it
                        const bottom = $(window).scrollTop() + window.innerHeight
                        const computedOffset = element.offset().top - bottom + element.height()
                        $('html,body').animate({scrollTop: computedOffset}, 1000);
                        return false;
                    }
                   return true;
                }
                if(scope.scrollEntry){
                    checkIfInView(element);
                    scope.scrollEntry = false;
                }
            },
        };
    }]);