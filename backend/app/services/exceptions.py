class UserAlreadyExistsError(Exception):
    pass


class EmailPendingApprovalError(Exception):
    pass


class EmailAlreadyApprovedError(Exception):
    pass


class EmailBlockedError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


class UserBlockedError(Exception):
    pass


class UserPendingApprovalError(Exception):
    pass


class UserNotApprovedError(Exception):
    pass
