import mongomock.collection

# mongomock 4.3 predates the `sort` argument that newer pymongo passes for each
# UpdateOne in bulk_write. Drop it so the in-memory database works in tests.
_add_update = mongomock.collection.BulkOperationBuilder.add_update


def _add_update_without_sort(self, *args, sort=None, **kwargs):
    return _add_update(self, *args, **kwargs)


mongomock.collection.BulkOperationBuilder.add_update = _add_update_without_sort
