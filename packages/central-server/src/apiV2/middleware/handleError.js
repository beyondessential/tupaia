import winston from 'winston';
import { InternalServerError } from '@tupaia/utils';

const writeErrorLog = async (database, error, apiRequestLogId) => {
  try {
    await database.create('error_log', {
      message: error.message,
      type: error.constructor.name,
      api_request_log_id: apiRequestLogId,
    });
  } catch (loggingError) {
    winston.error(`Failed to write to error_log: ${loggingError.message}`);
  }
};

export const handleError = (err, req, res, next) => {
  if (process.env.NODE_ENV === 'test') {
    console.error(err);
  }

  const { database, apiRequestLogId } = req;
  let error = err;
  if (!error.respond) {
    error = new InternalServerError(err);
  }
  if (database) {
    // Not awaited, so the response isn’t held up. Not worth falling over failed log.
    void writeErrorLog(database, error, apiRequestLogId);
  }
  winston.error(err);
  error.respond(res);
};
