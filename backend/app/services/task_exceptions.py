class TaskNotFoundError(Exception):
    pass


class TaskAccessDeniedError(Exception):
    pass


class InvalidFileError(Exception):
    pass


class TaskNotReadyError(Exception):
    pass


class TaskAlreadyDistributedError(Exception):
    pass
