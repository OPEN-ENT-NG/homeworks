package fr.wseduc.homeworks.services;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import fr.wseduc.homeworks.explorer.HomeworksExplorerPlugin;
import fr.wseduc.homeworks.to.EntryStatus;
import io.vertx.core.Future;
import io.vertx.core.Promise;
import io.vertx.core.logging.Logger;
import io.vertx.core.logging.LoggerFactory;
import org.entcore.common.explorer.IdAndVersion;
import org.entcore.common.mongodb.MongoDbResult;
import org.entcore.common.service.impl.MongoDbCrudService;
import org.entcore.common.user.UserInfos;
import io.vertx.core.Handler;
import org.bson.conversions.Bson;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;

import fr.wseduc.mongodb.MongoDb;
import fr.wseduc.mongodb.MongoQueryBuilder;
import fr.wseduc.mongodb.MongoUpdateBuilder;
import fr.wseduc.webutils.Either;

import static com.mongodb.client.model.Filters.*;

/**
 * MongoDB implementation of the homework notebooks REST service.
 * Methods are self-explanatory. (CRUD)
 */
public class HomeworksServiceMongoImpl extends MongoDbCrudService implements HomeworksService{
	static final String HOMEWORK_ENTRIES_STATUS = "homeworks.entriesStatus";
	static final Logger log = LoggerFactory.getLogger(HomeworksServiceMongoImpl.class);
	private final String collection;
	private final MongoDb mongo;
	private final HomeworksExplorerPlugin explorerPlugin;

	public HomeworksServiceMongoImpl(final String collection, final HomeworksExplorerPlugin plugin) {
		super(collection);
		this.explorerPlugin = plugin;
		this.collection = collection;
		this.mongo = MongoDb.getInstance();
	}

	public void createHomework(UserInfos user, JsonObject data, final Optional<Number> folderId, Handler<Either<String, JsonObject>> handler) {
		data.put("trashed", 0);
		data.put("name", data.getString("title"));
		super.create(data, user, res -> {
			if(res.isRight()){
				// If the homeworks has been created, notify Explorer
				final JsonObject newHomework = data.copy();
				// set the version to the current timestamp
				newHomework.put("version", System.currentTimeMillis());
				// set the id to the id of the created homework
				newHomework.put("_id", res.right().getValue().getString("_id"));
				// notify the explorer
				explorerPlugin.notifyUpsert(user, newHomework, folderId)
						.onSuccess(e -> {
							// on success return data
							handler.handle(res);
						})
						.onFailure(e -> {
							// on error return message
							handler.handle(new Either.Left<>(e.getMessage()));
						});
			} else {
				// on error return message
				handler.handle(res);
			}
		});
	}

	public void listHomeworks(UserInfos user, Handler<Either<String, JsonArray>> handler) {
		List<Bson> groups = new ArrayList<>();
		groups.add(eq("userId", user.getUserId()));
		for (String gpId : user.getGroupsIds()) {
			groups.add(eq("groupId", gpId));
		}

		Bson query = or(
				eq("owner.userId", user.getUserId()),
				elemMatch("shared", or(groups)));

		JsonObject projection = new JsonObject();
		projection.put("data", 0);

		//Useless - data is sorted using angular
		//JsonObject sort = new JsonObject().put("modified", -1);

		mongo.find(collection, MongoQueryBuilder.build(query), new JsonObject(), projection, MongoDbResult.validResultsHandler(handler));
	}

	public void getHomework(String id, Handler<Either<String, JsonObject>> handler) {
		mongo.findOne(collection, MongoQueryBuilder.build(eq("_id", id)), MongoDbResult.validResultHandler(handler));
	}

	public void updateHomework(UserInfos user, String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {
		String thumbnail = data.getString("thumbnail");
		data.put("thumbnail", thumbnail == null ? "" : thumbnail);
		if(data.containsKey("title"))
			data.put("name", data.getString("title")).put("modified", MongoDb.now());
		super.update(id, data, res -> {
			if (res.isRight()) {
				// If the homework has been updated, notify Explorer
				data.put("_id", id);
				// set the version to the current timestamp
				data.put("version", System.currentTimeMillis());
				// notify the explorer
				explorerPlugin.notifyUpsert(user, data)
						.onSuccess(e -> {
							// on success return data
							handler.handle(res);
						})
						.onFailure(e -> {
							// on error return message
							handler.handle(new Either.Left<>(e.getMessage()));
						});
			} else {
				// on error return message
				handler.handle(res);
			}
		});
	}

	public void updateHomeworkEntries(UserInfos user, String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {
		super.update(id, data, handler);
	}

	public void trashHomework(String id, Handler<Either<String, JsonObject>> handler) {
		Bson query = eq("_id", id);
		MongoUpdateBuilder modifier = new MongoUpdateBuilder();
		modifier.set("trashed", 1)
				.set("modified", MongoDb.now())
				.unset("shared");

		mongo.update(collection, MongoQueryBuilder.build(query), modifier.build(), MongoDbResult.validActionResultHandler(handler));
		//super.update(id, data, handler);
	}

	public void recoverHomework(String id, Handler<Either<String, JsonObject>> handler) {
		JsonObject data = new JsonObject();
		data.put("trashed", 0);

		super.update(id, data, handler);
	}

	public void deleteHomework(UserInfos user, String id, Handler<Either<String, JsonObject>> handler) {
		super.delete(id, e -> {
			if(e.isRight()){
				// If the homework has been deleted, delete the entry status
				this.deleteEntryStatus(new EntryStatusFilter(id)).onComplete(event -> {
					// If the entry status has been deleted, notify Explorer
					explorerPlugin.notifyDeleteById(user, new IdAndVersion(id, System.currentTimeMillis()))
							.onSuccess(onSuccess -> {
								// on success return data
								handler.handle(e);
							})
							.onFailure(error -> {
								// on error return message
								handler.handle(new Either.Left<>(error.getMessage()));
							});
				});
			}else {
				// on error return message
				handler.handle(e);
			}
		});
	}

	public void updateEntry(String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {

		final String date = data.getString("date");
		final String title = data.getString("title");
		final String value = data.getString("value");
		final String entryid = data.getString("entryid");
		final String repeatid = data.getString("repeatid");
		final ArrayList<String> dateArray = new ArrayList<>();
		dateArray.add(date);

		//1st request to initialize the object within the "data" array if the date key is not present

		final Bson criteriaBuilder = and(eq("_id", id), nin("data.date", dateArray));

		final JsonObject entry_query = new JsonObject().put("date", date).put("entries", new ArrayList<String>());
		final MongoUpdateBuilder modifierBuilder = new MongoUpdateBuilder();
		modifierBuilder.addToSet("data", entry_query);

		mongo.update(collection, MongoQueryBuilder.build(criteriaBuilder), modifierBuilder.build(),
				MongoDbResult.validResultHandler(event-> {
						if (event.isLeft()) {
							handler.handle(event);
							return;
						}
						//2nd request to check if entry already exists

						final ArrayList<String> entryidArray = new ArrayList<>();
						entryidArray.add(entryid);

						final Bson criteriaBuilder2 = and(
								eq("_id", id),
								elemMatch("data", eq("date", date)),
								elemMatch("data.entries", eq("_id", entryid)));

						mongo.findOne(collection, MongoQueryBuilder.build(criteriaBuilder2),
								MongoDbResult.validResultHandler(res -> {
							if (res.isLeft()) {
								handler.handle(res);
								return;
							}
							if (res.right().getValue().size() > 0) {
								// Entry already exists, we must update it

								JsonObject u = new JsonObject();
								JsonObject set = new JsonObject().put("data.$[day].entries.$[entry].title", title)
										.put("data.$[day].entries.$[entry].value", value)
										.put("entriesModified", MongoDb.now())
										.put("modified", MongoDb.now());
								if (repeatid != null) {
									set.put("data.$[day].entries.$[entry].repeatId", repeatid);
								} else {
									u.put("$unset", new JsonObject().put("data.$[day].entries.$[entry].repeatId", ""));
								}
								u.put("$set", set);

								JsonObject jo = new JsonObject()
										.put("update", collection)
										.put("updates", new JsonArray()
												.add(new JsonObject()
														.put("q", new JsonObject().put("_id", id))
														.put("u", u)
														.put("arrayFilters", new JsonArray()
																.add(new JsonObject().put("day.date", date))
																.add(new JsonObject().put("entry._id", entryid)))));

								mongo.command(jo.encode(), MongoDbResult.validResultHandler(handler));
							} else {
								// Else we add it

								JsonObject entry = new JsonObject().put("title", title)
										.put("value", value)
										.put("_id", entryid);
								if (repeatid != null) {
									entry.put("repeatId", repeatid);
								}

								JsonObject jo = new JsonObject()
										.put("update", collection)
										.put("updates", new JsonArray()
												.add(new JsonObject()
														.put("q", new JsonObject().put("_id", id))
														.put("u", new JsonObject()
																.put("$push", new JsonObject()
																		.put("data.$[day].entries", entry))
																.put("$set", new JsonObject()
																		.put("entriesModified", MongoDb.now())
																		.put("modified", MongoDb.now())))
														.put("arrayFilters", new JsonArray()
																.add(new JsonObject().put("day.date", date)))));

								mongo.command(jo.encode(), MongoDbResult.validResultHandler(handler));
							}
						}));

					}));
	}

	@Override
	public void deleteEntry(String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {

		final String date = data.getString("date");
		final String entryid = data.getString("entryid");


		JsonObject jo = new JsonObject()
				.put("update", collection)
				.put("updates", new JsonArray()
						.add(new JsonObject()
								.put("q", new JsonObject().put("_id", id))
								.put("u", new JsonObject()
										.put("$pull", new JsonObject()
												.put("data.$[day].entries", new JsonObject()
														.put("_id", entryid)))
										.put("$set", new JsonObject()
												.put("entriesModified", MongoDb.now())
												.put("modified", MongoDb.now())))
								.put("arrayFilters", new JsonArray()
										.add(new JsonObject().put("day.date", date)))));

		mongo.command(jo.encode(), MongoDbResult.validResultHandler(e -> {
			if(e.isRight()){
				this.deleteEntryStatus(new EntryStatusFilter(id, entryid)).onComplete(event -> {
					handler.handle(e);
				});
			}else {
				handler.handle(e);
			}
		}));

	}

	@Override
	public Future<List<EntryStatus>> getEntriesStatus(String homeworkId, String entryId, String repeatId, UserInfos user,
													  JsonArray relatives) {
		final Promise<List<EntryStatus>> promise = Promise.promise();

		// mongo filter
		final HomeworksService.EntryStatusFilter filter = new HomeworksService.EntryStatusFilter(homeworkId, entryId, repeatId);

		// adding homeworkId, entryId and repeatId to the mongo filters
		final List<Bson> filters = new ArrayList<>();
		filters.add(eq("homeworkId", filter.homeworkId));
		filter.entryId.ifPresent(id -> filters.add(eq("entryId", id)));
		filter.repeatId.ifPresent(id -> filters.add(eq("repeatId", id)));

		// add userIds to the filters (see getStatusUserIds method for more information about userIds to retrieve)
		final List<String> userIds = getStatusUserIds(user, relatives);
		filters.add(in("userId", userIds));

		mongo.find(HOMEWORK_ENTRIES_STATUS, MongoQueryBuilder.build(and(filters)), MongoDbResult.validResultsHandler(event -> {
			if (event.isRight()) {
				promise.complete(event.right().getValue()
						.stream()
						.map(object -> ((JsonObject)object).mapTo(EntryStatus.class))
						.collect(Collectors.toList()));
			} else {
				log.error("[getEntryStatus]",event.left().getValue());
				promise.fail(event.left().getValue());
			}
		}));
		return promise.future();
	}

	/**
	 * Get userIds to add to entry statys retrieval, rules to follow:
	 * - current user is a student: get relative Ids + current user id
	 * - current user is a relative: get children Ids + current user id
	 * @param user the current user
	 * @param relatives relatives retrieved from the bus call getUserRelatives, may be empty
	 * @return List of user ids (String)
	 */
	protected List<String> getStatusUserIds(UserInfos user, JsonArray relatives) {
		final List<String> userIds = new ArrayList<>();

		userIds.add(user.getUserId());
		if ("Relative".equals(user.getType()) && user.getChildrenIds() != null) {
			userIds.addAll(user.getChildrenIds());
		}

		if ("Student".equals(user.getType()) && relatives != null && !relatives.isEmpty()) {
			for (Object relative : relatives) {
				if (!(relative instanceof JsonObject)) {
					continue;
				}
				final JsonObject relativeData = ((JsonObject) relative)
						.getJsonObject("relative", new JsonObject())
						.getJsonObject("data");
				if (relativeData != null) {
					final String relativeId = relativeData.getString("id");
					if (relativeId != null && !relativeId.isEmpty()) {
						userIds.add(relativeId);
					}
				}
			}
		}
		return userIds;
	}

	@Override
	public Future<JsonObject> updateEntryStatus(EntryId id, UserInfos user, boolean finished) {
		final Promise<JsonObject> promise = Promise.promise();
		getHomework(id.homeworkId, homeworkEvent -> {
			if(homeworkEvent.isLeft()){
				promise.fail("homework.notfound");
				return;
			}
			final JsonArray datas = homeworkEvent.right().getValue().getJsonArray("data", new JsonArray());
			Optional<String> repeatIdOpt = Optional.empty();
			// search repeatId if exists
			for(final Object data : datas){
				if(data instanceof  JsonObject){
					final JsonArray entries = ((JsonObject) data).getJsonArray("entries", new JsonArray());
					for(Object entry : entries){
						if(entry instanceof  JsonObject){
							final String currentEntryId = ((JsonObject) entry).getString("_id");
							final String currentRepeatId = ((JsonObject) entry).getString("repeatId");
							if(id.entryId.equals(currentEntryId)){
								repeatIdOpt = Optional.ofNullable(currentRepeatId);
							}
						}
					}
				}
			}
			final Bson query = and(
					eq("homeworkId", id.homeworkId),
					eq("entryId", id.entryId),
					eq("userId", user.getUserId())
			);

			final MongoUpdateBuilder modifier = new MongoUpdateBuilder();
			final JsonObject modified = MongoDb.now();
			modifier.set("finished", finished);
			modifier.set("userName", user.getUsername());
			modifier.set("modified", modified);

            repeatIdOpt.ifPresent(s -> modifier.set("repeatId", s));

			mongo.update(HOMEWORK_ENTRIES_STATUS, MongoQueryBuilder.build(query), modifier.build(), true, false, MongoDbResult.validResultHandler(event -> {
				if (event.isRight()) {
					promise.complete(event.right().getValue()
							.put("modified", modified)
							.put("userName", user.getUsername()));
				} else {
					log.error("[updateEntryStatus]",event.left().getValue());
					promise.fail(event.left().getValue());
				}
			}));
		});
		return promise.future();
	}

	@Override
	public Future<Void> deleteEntryStatus(EntryStatusFilter filter) {
		final Promise<Void> promise = Promise.promise();
		final List<Bson> filters = new ArrayList<>();
		filters.add(eq("homeworkId", filter.homeworkId));
		if(filter.entryId.isPresent()){
			filters.add(eq("entryId", filter.entryId.get()));
		}
		if(filter.repeatId.isPresent()){
			filters.add(eq("repeatId", filter.repeatId.get()));
		}
		this.mongo.delete(HOMEWORK_ENTRIES_STATUS, MongoQueryBuilder.build(and(filters)), MongoDbResult.validActionResultHandler(event->{
			if (event.isRight()) {
				promise.complete();
			} else {
				log.error("[deleteEntryStatus]",event.left().getValue());
				promise.fail(event.left().getValue());
			}
		}));
		return promise.future();
	}

	@Override
	public void updateRepeat(String id, JsonObject repeat, Handler<Either<String, JsonObject>> handler) {
		final String repeatId = repeat.getString("id");
		final Bson criteriaBuilder = and(eq("_id", id), elemMatch("repeats", eq("id", repeatId)));
		mongo.findOne(collection, MongoQueryBuilder.build(criteriaBuilder),
				MongoDbResult.validResultHandler(res -> {
					if (res.isLeft()) {
						handler.handle(res);
						return;
					}
					final JsonObject jo;
					if (res.right().getValue().size() > 0) {
						// The repeat already exists, we must update it
						jo = new JsonObject()
								.put("update", collection)
								.put("updates", new JsonArray()
										.add(new JsonObject()
												.put("q", new JsonObject().put("_id", id))
												.put("u", new JsonObject()
														.put("$set", new JsonObject()
																.put("repeats.$[repeat]", repeat)))
												.put("arrayFilters", new JsonArray()
														.add(new JsonObject().put("repeat.id", repeatId)))));
					} else {
						// The repeat doesn't exist, we must add it
						jo = new JsonObject()
								.put("update", collection)
								.put("updates", new JsonArray()
										.add(new JsonObject()
												.put("q", new JsonObject().put("_id", id))
												.put("u", new JsonObject()
														.put("$push", new JsonObject()
																.put("repeats", repeat)))));
					}
					mongo.command(jo.encode(), MongoDbResult.validResultHandler(handler));
				}));
	}

	@Override
	public void deleteRepeat(String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {

		final String repeatid = data.getString("repeatid");
		final String entryid = data.getString("entryid");
		final String date = data.getString("date");
		// dont need to delete EntryStatus by repeat
		JsonObject jo = new JsonObject()
				.put("update", collection)
				.put("updates", new JsonArray()
						.add(new JsonObject()
								.put("q", new JsonObject().put("_id", id))
								.put("u", new JsonObject()
										.put("$pull", new JsonObject()
												.put("repeats", new JsonObject()
														.put("id", repeatid)))
										.put("$set", new JsonObject()
												.put("entriesModified", MongoDb.now())
												.put("modified", MongoDb.now()))
										.put("$unset", new JsonObject()
												.put("data.$[day].entries.$[entry].repeatId", "")))
								.put("arrayFilters", new JsonArray()
										.add(new JsonObject().put("day.date", date))
										.add(new JsonObject().put("entry._id", entryid)))));

		mongo.command(jo.encode(), MongoDbResult.validResultHandler(handler));

	}

}
