### Solution Walkthrough
Separating `AppError` from unexpected `Error` instances prevents accidental leakage of internal secrets (database credentials, file paths, stack traces) while still giving clients clear, structured error codes for expected failures.
