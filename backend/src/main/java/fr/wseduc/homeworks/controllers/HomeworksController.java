package fr.wseduc.homeworks.controllers;

import static fr.wseduc.webutils.Utils.handlerToAsyncHandler;
import static org.entcore.common.http.response.DefaultResponseHandler.arrayResponseHandler;
import static org.entcore.common.http.response.DefaultResponseHandler.defaultResponseHandler;

import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;
import java.util.stream.Collectors;

import fr.wseduc.homeworks.Homeworks;
import fr.wseduc.homeworks.explorer.HomeworksExplorerPlugin;
import fr.wseduc.homeworks.services.HomeworksService;
import fr.wseduc.homeworks.services.HomeworksServiceMongoImpl;
import fr.wseduc.homeworks.to.EntryStatus;
import fr.wseduc.mongodb.MongoDb;
import fr.wseduc.rs.*;
import fr.wseduc.security.ActionType;
import fr.wseduc.security.SecuredAction;
import fr.wseduc.webutils.Either;
import fr.wseduc.webutils.I18n;
import fr.wseduc.webutils.request.RequestUtils;

import io.vertx.core.*;
import io.vertx.core.logging.Logger;
import io.vertx.core.logging.LoggerFactory;
import org.entcore.common.events.EventHelper;
import org.entcore.common.mongodb.MongoDbControllerHelper;
import org.entcore.common.user.UserInfos;
import org.entcore.common.user.UserUtils;
import org.entcore.common.events.EventStore;
import org.entcore.common.events.EventStoreFactory;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;
import org.vertx.java.core.http.RouteMatcher;

/**
 * Vert.x back end controller for the [Homework notebooks] application.
 */
public class HomeworksController extends MongoDbControllerHelper {

	//Computation service
	private final HomeworksService homeworksService;
	private EventHelper eventHelper;
	static final String RESOURCE_NAME = "homework";
	static final String ACTIVITY_RESOURCE_NAME = "homework_activity";
	private final I18n i18n = I18n.getInstance();
	private final HomeworksExplorerPlugin explorerPlugin;

	private static final Logger log = LoggerFactory.getLogger(HomeworksController.class);

	//Permissions
	private static final String
		read_only 			= "homeworks.view",
		modify 				= "homeworks.create",
		manage_ressource	= "homeworks.manager",
		contrib_ressource	= "homeworks.contrib",
		view_ressource		= "homeworks.read";

	/**
	 * Creates a new homeworks controller.
	 * @param collection Name of the collection stored in the mongoDB database.
	 */
	public HomeworksController(String collection, final HomeworksExplorerPlugin plugin) {
		super(collection);
		this.explorerPlugin = plugin;
		homeworksService = new HomeworksServiceMongoImpl(collection, plugin);
		final EventStore eventStore = EventStoreFactory.getFactory().getEventStore(Homeworks.class.getSimpleName());
		this.eventHelper = new EventHelper(eventStore);
	}

	@Override
	public void init(Vertx vertx, JsonObject config, RouteMatcher rm, Map<String, fr.wseduc.webutils.security.SecuredAction> securedActions) {
		super.init(vertx, config, rm, securedActions);
		final Map<String, List<String>> groupedActions = new HashMap<>();
		this.setShareService(this.explorerPlugin.createShareService(groupedActions));
	}

	@Override
	protected Function<JsonObject, Optional<String>> jsonToOwnerId() {
		return json -> {
			return this.explorerPlugin.getCreatorForModel(json).map(user -> user.getUserId());
		};
	}

	/**
	 * Displays the homeworks home view.
	 * @param request Incoming request
	 */
	@Get("")
	@SecuredAction(read_only)
	public void view(HttpServerRequest request) {
		renderView(request, new JsonObject(), "index.html", null);
		eventHelper.onAccess(request);
	}

	/**
	 * Serves the SPA entry point for client-side (history mode) routes.
	 * The React router uses browser history (e.g. /homeworks/id/:resourceId), so on a
	 * page refresh the browser hits the backend with the deep path. Without this route
	 * the server returns a 404; here we serve index.html and let the client router resolve it.
	 *
	 * Secured as AUTHENTICATED (not a workflow right): this only renders the SPA shell, so
	 * any logged-in user may load it. Using @SecuredAction(read_only) here would register a
	 * NEW workflow action (HomeworksController|viewNotebook) that nobody is granted, causing
	 * a 401. The real authorization happens on the data calls (/get/:id is RESOURCE-secured).
	 * @param request Incoming request
	 */
	@Get("/id/:resourceId")
	@SecuredAction(value = read_only, type = ActionType.AUTHENTICATED)
	public void viewNotebook(HttpServerRequest request) {
		renderView(request, new JsonObject(), "index.html", null);
		eventHelper.onAccess(request);
	}

	//////////////
	//// CRUD ////
	//////////////

	/**
	 * Creates a new blank homework notebook, relying on the title and the icon.
	 * @param request Incoming request
	 */
	@Post("")
	@SecuredAction(modify)
	public void createHomework(final HttpServerRequest request) {
		UserUtils.getAuthenticatedUserInfos(eb, request).onSuccess(user -> {
			RequestUtils.bodyToJson(request, pathPrefix + "create", data -> {
				final Handler<Either<String, JsonObject>> handler = defaultResponseHandler(request);
				final Optional<Number> folderId = Optional.ofNullable(data.getNumber("folder"));
				homeworksService.createHomework(user, data, folderId, eventHelper.onCreateResource(request, RESOURCE_NAME, handler));
			});
		});
	}

	/**
	 * Returns the data associated with a notebook.
	 * @param request Incoming request containing the notebook id.
	 */
	@Get("/get/:id")
	@SecuredAction(value = view_ressource, type = ActionType.RESOURCE)
	public void getHomework(final HttpServerRequest request) {
		homeworksService.getHomework(request.params().get("id"), defaultResponseHandler(request));
	}

	/**
	 * Lists every homework notebook associated with the user.
	 * @param request Incoming request
	 */
	@Get("/list")
	@SecuredAction(value = read_only, type = ActionType.AUTHENTICATED)
	public void listHomeworks(final HttpServerRequest request) {
		UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
			public void handle(final UserInfos user) {
				if (user != null) {
					Handler<Either<String, JsonArray>> handler = arrayResponseHandler(request);
					homeworksService.listHomeworks(user, handler);
				} else {
					unauthorized(request);
				}
			}
		});
	}

	/**
	 * Updates a single homework notebook given its id, and new values for the title / thumbnail.
	 * @param request Incoming request
	 */
	@Put("/:id")
	@SecuredAction(value = contrib_ressource, type = ActionType.RESOURCE)
	public void updateHomeworks(final HttpServerRequest request) {
		UserUtils.getAuthenticatedUserInfos(eb, request).onSuccess(user -> {
			final String id = request.params().get("id");
			RequestUtils.bodyToJson(request, pathPrefix + "update", data -> {
				homeworksService.updateHomework(user, id, data, defaultResponseHandler(request));
			});
		});
	}

	/**
	 * Updates a homework notebook entries
	 * @param request Incoming request
	 */
	@Put("/:id/entries")
	@SecuredAction(value = contrib_ressource, type = ActionType.RESOURCE)
	public void updateHomeworkEntries(final HttpServerRequest request) {
		UserUtils.getAuthenticatedUserInfos(eb, request).onSuccess(user -> {
			final String id = request.params().get("id");
			RequestUtils.bodyToJson(request, data -> {
				homeworksService.updateHomeworkEntries(user, id, data, defaultResponseHandler(request));
			});
		});
	}

	/**
	 * Deletes a single homework notebook based on its id.
	 * @param request Incoming request
	 */
	@Delete("/:id")
	@SecuredAction(value = manage_ressource, type = ActionType.RESOURCE)
	public void deleteHomeworks(final HttpServerRequest request) {
		UserUtils.getAuthenticatedUserInfos(eb, request).onSuccess(user -> {
			final String id = request.params().get("id");
			homeworksService.deleteHomework(user, id, defaultResponseHandler(request));
		});
	}

	///////////////////
	//// TRASH BIN ////
	///////////////////

	/**
	 * Puts a notebook into the trash bin.
	 * @param request Client request containing the id of the notebook.
	 */
	@Put("/:id/trash")
	@SecuredAction(value = manage_ressource, type = ActionType.RESOURCE)
	public void trashHomeworks(final HttpServerRequest request) {
		final String id = request.params().get("id");
		homeworksService.trashHomework(id, defaultResponseHandler(request));
	}

	/**
	 * Recovers a notebook from the trash bin.
	 * @param request Client request containing the id of the notebook.
	 */
	@Put("/:id/recover")
	@SecuredAction(value = manage_ressource, type = ActionType.RESOURCE)
	public void recoverHomeworks(final HttpServerRequest request) {
		final String id = request.params().get("id");
		homeworksService.recoverHomework(id, defaultResponseHandler(request));
	}

	/////////////////
	//// SHARING ////
	/////////////////

	/**
	 * Lists sharing rights.
	 * @param request Client request containing the id of the notebook.
	 */
	@Get("/share/json/:id")
	@SecuredAction(value = view_ressource, type = ActionType.RESOURCE)
	public void listRights(final HttpServerRequest request) {
		super.shareJson(request, false);
	}

	/**
	 * Adds sharing rights.
	 * @param request Client request containing the id of the notebook.
	 */
	@Put("/share/json/:id")
	@SecuredAction(value = manage_ressource, type = ActionType.RESOURCE)
	public void addRights(final HttpServerRequest request) {
		UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
			public void handle(UserInfos user) {
				if(user == null){
					badRequest(request);
					return;
				}

				JsonObject params = new JsonObject()
						.put("uri", "/userbook/annuaire#" + user.getUserId() + "#" + user.getType())
						.put("username", user.getUsername())
						.put("resourceUri", pathPrefix + "#/view-homeworks/" + request.params().get("id"));

				shareJsonSubmit(request, "homeworks.share", false, params, null);
			}
		});
	}

	/**
	 * Drops sharing rights.
	 * @param request Client request containing the id of the notebook.
	 */
	@Put("/share/remove/:id")
	@SecuredAction(value = manage_ressource, type = ActionType.RESOURCE)
	public void dropRights(final HttpServerRequest request) {
		super.removeShare(request, false);
	}

	@Put("/share/resource/:id")
	@SecuredAction(value = manage_ressource, type = ActionType.RESOURCE)
	public void shareResource(final HttpServerRequest request) {
		request.pause();
		UserUtils.getUserInfos(eb, request, user -> {
			if (user != null) {
				final String id = request.params().get("id");
				if(id == null || id.trim().isEmpty()) {
					badRequest(request, "invalid.id");
					return;
				}

				homeworksService.getHomework(id, event -> {
					if(event.isRight()){
						final JsonObject homework = event.right().getValue();

						JsonObject params = new JsonObject()
							.put("uri", "/userbook/annuaire#" + user.getUserId() + "#" + user.getType())
							.put("username", user.getUsername())
							.put("resourceUri", pathPrefix + "#/view-homeworks/" + id)
							.put("pushNotif", new JsonObject().put("title", "homeworks.share").put("body",
								user.getUsername() + " : "
										//+ I18n.getInstance().translate("pushnotif.homeworks.shared", getHost(request), I18n.acceptLanguage(request))
										//+ " "
										+ homework.getString("name", "")));

						request.resume();

						shareResource(request, "homeworks.share", false, params, null);
					}
				});
			}
		});
	}

	/////////////////
	//// ENTRIES ////
	/////////////////

	@Put("/:id/entries/repeat")
	@SecuredAction(value = contrib_ressource, type = ActionType.RESOURCE)
	public void createRepeat(final HttpServerRequest request) {
		final String homeworkId = request.params().get("id");
		UserUtils.getUserInfos(eb, request, user -> {
				if(user == null){
					badRequest(request);
					return;
				}
				RequestUtils.bodyToJson(request, pathPrefix + "repeat", data -> {
					homeworksService.getHomework(homeworkId, event -> {
						if(event.isLeft()){
							defaultResponseHandler(request).handle(event);
							return;
						}
						final JsonObject homework = event.right().getValue();
						final boolean doNotify = shouldNotify(homework);

						final JsonObject repeat = data.getJsonObject("repeat");
						homeworksService.updateRepeat(homeworkId, repeat, handler -> {
							if (handler.isLeft()) {
								renderError(request, new JsonObject().put("error", handler.left().getValue()));
								return;
							}
							final JsonArray deleteEntries = data.getJsonArray("deleteEntries");
							final Promise<Void> deletePromise = Promise.promise();
							final Handler<Either<String, JsonObject>> deleteHandler = new Handler<Either<String, JsonObject>>() {
								@Override
								public void handle(Either<String, JsonObject> event) {
									if (event.isLeft()) {
										deletePromise.fail(event.left().getValue());
									}
									else if (!deleteEntries.isEmpty()) {
										final JsonObject entry = (JsonObject)(deleteEntries.remove(0));
										homeworksService.deleteEntry(homeworkId, entry, this);
									} else {
										deletePromise.complete();
									}
								}
							};
							deleteHandler.handle(new Either.Right<>(null));
							deletePromise.future().onComplete(finalDeleteHandler -> {
								if (finalDeleteHandler.failed()) {
									renderError(request, new JsonObject().put("error", finalDeleteHandler.cause().getMessage()));
									return;
								}
								final JsonArray newEntries = data.getJsonArray("newEntries");
								final Promise<Void> updatePromise = Promise.promise();
								final Handler<Either<String, JsonObject>> updateHandler = new Handler<Either<String, JsonObject>>() {
									@Override
									public void handle(Either<String, JsonObject> event) {
										if (event.isLeft()) {
											updatePromise.fail(event.left().getValue());
										}
										else if (!newEntries.isEmpty()) {
											final JsonObject entry = (JsonObject)(newEntries.remove(0));
											homeworksService.updateEntry(homeworkId, entry, this);
										} else {
											updatePromise.complete();
										}
									}
								};
								updateHandler.handle(new Either.Right<>(null));
								updatePromise.future().onComplete(finalUpdateHandler -> {
									if (finalUpdateHandler.failed()) {
										renderError(request, new JsonObject().put("error", finalUpdateHandler.cause().getMessage()));
										return;
									}
									if (doNotify) {
										notifyHomeWorkModified(request, homework, user);
									}
									request.response().setStatusCode(200).end();
								});
							});
						});
					});
				});
		});
	}


	@Put("/:id/entries/repeat/delete")
	@SecuredAction(value = contrib_ressource, type = ActionType.RESOURCE)
	public void deleteRepeat(final HttpServerRequest request) {
		final String homeworkId = request.params().get("id");
		UserUtils.getUserInfos(eb, request, user -> {
			if (user == null) {
				badRequest(request);
				return;
			}
			RequestUtils.bodyToJson(request, pathPrefix + "delete", data -> {
				homeworksService.getHomework(homeworkId, event -> {
					if (event.isLeft()) {
						defaultResponseHandler(request).handle(event);
						return;
					}
					final JsonObject homework = event.right().getValue();
					final boolean doNotify = shouldNotify(homework);

					final JsonArray deleteEntries = data.getJsonArray("deleteEntries");
					final Promise<Void> deletePromise = Promise.promise();
					final Handler<Either<String, JsonObject>> deleteHandler = new Handler<Either<String, JsonObject>>() {
						@Override
						public void handle(Either<String, JsonObject> event) {
							if (event.isLeft()) {
								deletePromise.fail(event.left().getValue());
							}
							else if (!deleteEntries.isEmpty()) {
								final JsonObject entry = (JsonObject)(deleteEntries.remove(0));
								homeworksService.deleteEntry(homeworkId, entry, this);
							} else {
								deletePromise.complete();
							}
						}
					};
					deleteHandler.handle(new Either.Right<>(null));
					deletePromise.future().onComplete(finalDeleteHandler -> {
						if (finalDeleteHandler.failed()) {
							renderError(request, new JsonObject().put("error", finalDeleteHandler.cause().getMessage()));
							return;
						}
						homeworksService.deleteRepeat(homeworkId, data, finalHandler -> {
							if (finalHandler.isLeft()) {
								renderError(request, new JsonObject().put("error", finalHandler.left().getValue()));
								return;
							}
							if (doNotify) {
								notifyHomeWorkModified(request, homework, user);
							}
							request.response().setStatusCode(200).end();
						});
					});
				});
			});
		});
	}

	/**
	 * Given a list of dates and entryIds, create the entries or replaces the current value at their respective date.
	 * @param request Request containing the notebook id.
	 */
	@Put("/:id/entries/recurrence")
	@SecuredAction(value = contrib_ressource, type = ActionType.RESOURCE)
	public void modifyRecurrenceEntries(final HttpServerRequest request) {
		final String homeworkId = request.params().get("id");
		UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
			public void handle(final UserInfos user) {
				if(user == null){
					badRequest(request);
					return;
				}
				RequestUtils.bodyToJson(request, pathPrefix + "recurrence", new Handler<JsonObject>() {
					public void handle(final JsonObject data) {
						homeworksService.getHomework(homeworkId, new Handler<Either<String,JsonObject>>() {
							public void handle(Either<String, JsonObject> event) {
								if(event.isLeft()){
									defaultResponseHandler(request).handle(event);
									return;
								}

								final JsonObject homework = event.right().getValue();
								final boolean doNotify = shouldNotify(homework);

								final JsonArray dates = data.getJsonArray("entries");
								List<Future<Void>> list = new ArrayList<>();

								dates.forEach(elem -> {
									final Promise<Void> promise = Promise.promise();
									list.add(promise.future());
									homeworksService.updateEntry(homeworkId, (JsonObject)elem, handler -> {
										if (handler.isRight()) {
											promise.complete();
										} else {
											promise.fail(handler.left().getValue());
										}
									});
								});

								Future.join(list).onComplete(compositeFutureAsyncResult -> {
									if (compositeFutureAsyncResult.succeeded() && doNotify) {
										notifyHomeWorkModified(request, homework, user);
									}
									defaultResponseHandler(request).handle(event);
								});
							}
						});
					}
				});
			}
		});

	}

	/**
	 * Given a list of dates and entryIds, delete the current value at their respective date.
	 * @param request Request containing the notebook id.
	 */
	@Put("/:id/entries/recurrence/delete")
	@SecuredAction(value = contrib_ressource, type = ActionType.RESOURCE)
	public void deleteRecurrenceEntries(final HttpServerRequest request) {
		final String homeworkId = request.params().get("id");
		UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
			public void handle(final UserInfos user) {
				if(user == null){
					badRequest(request);
					return;
				}
				RequestUtils.bodyToJson(request, pathPrefix + "recurrence", new Handler<JsonObject>() {
					public void handle(final JsonObject data) {
						homeworksService.getHomework(homeworkId, new Handler<Either<String,JsonObject>>() {
							public void handle(Either<String, JsonObject> event) {
								if(event.isLeft()){
									defaultResponseHandler(request).handle(event);
									return;
								}

								final JsonObject homework = event.right().getValue();
								final boolean doNotify = shouldNotify(homework);

								final JsonArray dates = data.getJsonArray("entries");
								List<Future<Void>> list = new ArrayList<>();

								dates.forEach(elem -> {
									final Promise<Void> promise = Promise.promise();
									list.add(promise.future());
									homeworksService.deleteEntry(homeworkId, (JsonObject)elem, handler -> {
										if (handler.isRight()) {
											promise.complete();
										} else {
											promise.fail(handler.left().getValue());
										}
									});
								});

								Future.join(list).onComplete(compositeFutureAsyncResult -> {
									if (compositeFutureAsyncResult.succeeded() && doNotify) {
										notifyHomeWorkModified(request, homework, user);
									}
									defaultResponseHandler(request).handle(event);
								});
							}
						});
					}
				});
			}
		});

	}

	/////////////////
	//// SINGLE ENTRY ////
	/////////////////

	/**
	 * Creates or updates a single entry within a notebook
	 * @param request Request containing the notebook id.
	 */
	@Put("/:id/entry")
	@SecuredAction(value = contrib_ressource, type = ActionType.RESOURCE)
	public void modifyEntry(final HttpServerRequest request) {
		final String homeworkId = request.params().get("id");
		UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
			public void handle(final UserInfos user) {
				if(user == null){
					badRequest(request);
					return;
				}
				RequestUtils.bodyToJson(request, pathPrefix + "entry", new Handler<JsonObject>() {
					public void handle(final JsonObject data) {
						homeworksService.getHomework(homeworkId, new Handler<Either<String,JsonObject>>() {
							public void handle(Either<String, JsonObject> event) {
								if(event.isLeft()){
									defaultResponseHandler(request).handle(event);
									return;
								}

								final JsonObject homework = event.right().getValue();
								final boolean doNotify = shouldNotify(homework);

								homeworksService.updateEntry(homeworkId, data, new Handler<Either<String,JsonObject>>() {
									public void handle(Either<String, JsonObject> event) {
										if(event.isRight()){
											log.info(String.format(
												"User %s updated entry %s in homeworks %s",
												user.getUserId(),
												data.getString("entryid"),
												homeworkId
											));
											if(doNotify) {
												notifyHomeWorkModified(request, homework, user);
											}
										}
										if (event.isLeft()) {
											log.error("[Homeworks] Error: " + event.left().getValue());
										}

										renderJson(request, new JsonObject().put("status", "ok"));
										eventHelper.onCreateResource(request, ACTIVITY_RESOURCE_NAME);
									}
								});
							}
						});
					}
				});
			}
		});

	}

	@Get("/:id/entry/status")
	@SecuredAction(value = view_ressource, type = ActionType.RESOURCE)
	public void getEntryStatus(final HttpServerRequest request) {
		final String homeworkId = request.params().get("id");
		final String entryId = request.params().get("entryid");
		final String repeatId = request.params().get("repeatid");

		UserUtils.getAuthenticatedUserInfos(eb, request).onSuccess(user -> {
			// only students and relatives have status
			if (!"Student".equals(user.getType()) && !"Relative".equals(user.getType())) {
				renderJson(request, new JsonArray());
				return;
			}
			if ("Relative".equals(user.getType())) {
				renderEntryStatuses(request,
						this.homeworksService.getEntriesStatus(homeworkId, entryId, repeatId, user, null));
				return;
			}

			// get relatives in order to retrieve potential relatives status change
			JsonObject message = new JsonObject()
					.put("action", "getUserRelatives")
					.put("userId", user.getUserId());

			eb.request("directory", message, handlerToAsyncHandler(messageRes -> {
				JsonArray relatives = null;

				JsonObject body = messageRes.body();
				if ("ok".equals(body.getString("status"))) {
					relatives = body.getJsonArray("result");
				}

				// call the homeworks service to get entries status
				renderEntryStatuses(request,
						this.homeworksService.getEntriesStatus(homeworkId, entryId, repeatId, user, relatives));
			}));
		});
	}

	private void renderEntryStatuses(HttpServerRequest request, Future<List<EntryStatus>> statuses) {
		statuses.onSuccess(entries -> {
			final List<JsonObject> jsons = entries.stream().map(JsonObject::mapFrom).collect(Collectors.toList());
			renderJson(request, new JsonArray(jsons));
		}).onFailure(error -> {
			renderError(request, new JsonObject().put("error", error.getMessage()));
		});
	}
	/**
	 * Set an entry as finished for current user (if have read access on homeworks)
	 * @param request Request containing the notebook id.
	 */
	@Put("/:id/entry/status")
	@SecuredAction(value = view_ressource, type = ActionType.RESOURCE)
	public void updateEntryStatus(final HttpServerRequest request) {
		final String homeworkId = request.params().get("id");
		UserUtils.getAuthenticatedUserInfos(eb, request).onSuccess(user -> {
			// only students can
			if(!"Student".equals(user.getType()) && !"Relative".equals(user.getType())){
				forbidden(request);
				return;
			}

			RequestUtils.bodyToJson(request, pathPrefix + "entryStatus", data -> {
				if(data==null){
					badRequest(request);
					return;
				}
				final String entryid = data.getString("entryid");
				final boolean finished = data.getBoolean("finished", false);
				this.homeworksService.updateEntryStatus(new HomeworksService.EntryId(homeworkId, entryid), user, finished).onSuccess(e -> {
					renderJson(request, e);
				}).onFailure(e->{
					renderError(request, new JsonObject().put("error", e.getMessage()));
				});
			});
		});
	}

	/**
	 * Deletes a single entry within a notebook
	 * @param request Request containing the notebook id.
	 */
	@Put("/:id/entry/delete")
	@SecuredAction(value = contrib_ressource, type = ActionType.RESOURCE)
	public void deleteEntry(final HttpServerRequest request) {
		final String homeworkId = request.params().get("id");
		UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
			public void handle(final UserInfos user) {
				if(user == null){
					badRequest(request);
					return;
				}
				RequestUtils.bodyToJson(request, pathPrefix + "entry", new Handler<JsonObject>() {
					public void handle(final JsonObject data) {
						homeworksService.getHomework(homeworkId, new Handler<Either<String,JsonObject>>() {
							public void handle(Either<String, JsonObject> event) {
								if(event.isLeft()){
									defaultResponseHandler(request).handle(event);
									return;
								}

								final JsonObject homework = event.right().getValue();
								final boolean doNotify = shouldNotify(homework);

								homeworksService.deleteEntry(homeworkId, data, new Handler<Either<String,JsonObject>>() {
									public void handle(Either<String, JsonObject> event) {
										if(event.isRight() && doNotify){
											notifyHomeWorkModified(request, homework, user);
										}
										if (event.isLeft()) {
											log.error("[Homeworks] Error: " + event.left().getValue());
										}

										renderJson(request, new JsonObject().put("status", "ok"));
										eventHelper.onCreateResource(request, ACTIVITY_RESOURCE_NAME);
									}
								});
							}
						});
					}
				});
			}
		});

	}


	private boolean shouldNotify(JsonObject homework) {
		final Date lastUpdate = MongoDb.parseIsoDate(homework.getJsonObject("entriesModified",
				new JsonObject().put("$date", 0l)));

		final Calendar lastUpdateCal = Calendar.getInstance();
		lastUpdateCal.setTime(lastUpdate);

		final Calendar today = Calendar.getInstance();
		today.set(Calendar.HOUR_OF_DAY, 0);
		today.set(Calendar.MINUTE, 0);
		today.set(Calendar.SECOND, 0);
		today.set(Calendar.MILLISECOND, 0);

		return lastUpdateCal.before(today);
	}

	private void notifyHomeWorkModified(HttpServerRequest request, JsonObject homework, UserInfos user) {
		JsonArray sharedArray = homework.getJsonArray("shared", new JsonArray());
		final String owner = homework.getJsonObject("owner", new JsonObject()).getString("userId", "");
		if(!owner.equals(user.getUserId())){
			sharedArray.add(new JsonObject().put("userId", owner));
		}

		final List<String> recipients = new ArrayList<>();
		final AtomicInteger remaining = new AtomicInteger(sharedArray.size());

		final JsonObject params = new JsonObject()
				.put("resourceUri", pathPrefix + "#/view-homeworks/" + homework.getString("_id", ""))
				.put("resourceName", homework.getString("name", ""))
				.put("pushNotif", new JsonObject().put("title", "homeworks.entries.modified").put("body",
						I18n.getInstance().translate("pushnotif.homeworks.modified1", getHost(request), I18n.acceptLanguage(request))
								+ " "
								+ homework.getString("name", "")
								+ " "
								+ I18n.getInstance().translate("pushnotif.homeworks.modified2", getHost(request), I18n.acceptLanguage(request))));

		final Handler<Void> finalHandler = new Handler<Void>() {
			public void handle(Void v) {
				if (remaining.decrementAndGet() < 1) {
					notification.notifyTimeline(
							request,
							"homeworks.entries.modified",
							user,
							recipients,
							homework.getString("_id", ""),
							params);
				}
			}
		};

		for (Object j : sharedArray) {
			JsonObject json = (JsonObject) j;
			String userId = json.getString("userId");
			if (userId != null && !userId.equals(user.getUserId())) {
				recipients.add(userId);
				finalHandler.handle(null);
			} else {
				String groupId = json.getString("groupId");
				if (groupId != null) {
					UserUtils.findUsersInProfilsGroups(groupId, eb, user.getUserId(), false, new Handler<JsonArray>() {
						@Override
						public void handle(JsonArray event) {
							if (event != null) {
								for (Object o : event) {
									if (!(o instanceof JsonObject)) continue;
									JsonObject j = (JsonObject) o;
									String id = j.getString("id");
									recipients.add(id);
								}
							}
							finalHandler.handle(null);
						}
					});
				} else {
					finalHandler.handle(null);
				}
			}
		}
	}
}
