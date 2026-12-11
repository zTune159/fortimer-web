import type { Access, PayloadRequest } from 'payload'

export const isStaff = (req: PayloadRequest): boolean => req.user?.collection === 'users'

export const staffOnly: Access = ({ req }) => isStaff(req)

export const anyone: Access = () => true
