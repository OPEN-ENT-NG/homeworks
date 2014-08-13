package fr.wseduc.homeworks.tools;

import org.vertx.java.core.VoidHandler;
import org.vertx.java.core.http.HttpServerRequest;

public class HomeworksTools {

	/**
	 * Checks the String list for emptiness (null or empty).<br/>
	 * If one or more elements are found, a bad request is returned, otherwise the continuation object run method is executed.
	 * 
	 * @param request Source http request
	 * @param continuation Runnable object 
	 * @param stringList List of Strings
	 */
	public static void badRequestOnEmptiness(final HttpServerRequest request, VoidHandler continuation, String... stringList){
		for(String s : stringList){
			if(s == null || s.trim().isEmpty()){
				fr.wseduc.webutils.http.Renders.badRequest(request);
				return;
			}
		}
		continuation.handle(null);
	}
}
