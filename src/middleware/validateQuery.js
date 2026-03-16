import mongoose from 'mongoose';

function parseIntParam(value, fallback) {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function validateObjectIdParam(paramName = 'eventId') {
  return (req, res, next) => {
    const value = req.params[paramName];

    if (!mongoose.Types.ObjectId.isValid(value)) {
      return res.status(400).json({ error: `${paramName} має бути валідним ObjectId` });
    }

    return next();
  };
}

export function validateOffsetQuery({ allowedSortFields, defaultSort }) {
  return (req, res, next) => {
    const page = parseIntParam(req.query.page, 1);
    const limit = parseIntParam(req.query.limit, 10);
    const sort = req.query.sort ?? defaultSort;
    const order = req.query.order ?? 'asc';

    if (page === null || page < 1) {
      return res.status(400).json({ error: 'page має бути числом >= 1' });
    }

    if (limit === null || limit < 1 || limit > 50) {
      return res.status(400).json({ error: 'limit має бути в межах 1..50' });
    }

    if (!allowedSortFields.includes(sort)) {
      return res.status(400).json({ error: `sort має бути одним з: ${allowedSortFields.join(', ')}` });
    }

    if (!['asc', 'desc'].includes(order)) {
      return res.status(400).json({ error: 'order має бути asc або desc' });
    }

    req.validatedOffset = { page, limit, sort, order };
    return next();
  };
}

export function validateCursorQuery({ allowedSortFields, defaultSort }) {
  return (req, res, next) => {
    const limit = parseIntParam(req.query.limit, 10);
    const sort = req.query.sort ?? defaultSort;
    const order = req.query.order ?? 'asc';
    const cursor = req.query.cursor;

    if (limit === null || limit < 1 || limit > 50) {
      return res.status(400).json({ error: 'limit має бути в межах 1..50' });
    }

    if (!allowedSortFields.includes(sort)) {
      return res.status(400).json({ error: `sort має бути одним з: ${allowedSortFields.join(', ')}` });
    }

    if (!['asc', 'desc'].includes(order)) {
      return res.status(400).json({ error: 'order має бути asc або desc' });
    }

    if (cursor !== undefined && !mongoose.Types.ObjectId.isValid(cursor)) {
      return res.status(400).json({ error: 'cursor має бути валідним ObjectId' });
    }

    req.validatedCursor = { limit, sort, order, cursor };
    return next();
  };
}
