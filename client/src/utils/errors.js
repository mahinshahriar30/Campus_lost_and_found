// Maps the backend's English error messages to translation keys so
// every alert shown to the user is bilingual.
const MESSAGE_KEYS = {
  'Invalid email or password': 'err.invalidCredentials',
  'Email or student ID is already registered': 'err.duplicateUser',
  'You have already submitted a claim for this item': 'err.alreadyClaimed',
  'You cannot claim your own post': 'err.ownClaim',
  'This item is already resolved': 'err.alreadyResolved',
  'Item not found': 'err.itemNotFound',
  'Only the owner can resolve this item': 'err.notOwner',
  'Only the owner can delete this item': 'err.notOwner',
  'Only the item owner can review this claim': 'err.notOwner',
  'Please describe your proof of ownership (at least 10 characters)': 'val.claimShort',
  'Password must be at least 8 characters': 'val.passwordShort',
  'Please enter a valid email address': 'val.email',
  'All fields are required': 'val.required',
  'Title, type, description, location and date are required': 'val.required',
  'Only JPG, PNG, WEBP or GIF images are allowed': 'val.imageType',
  'Image is too large (max 5 MB)': 'val.imageSize',
  'Claim not found': 'err.claimNotFound',
}

export function getErrorMessage(err, t) {
  if (!err) return ''
  if (!err.response) return t('err.network')

  const { status, data } = err.response
  const message = data?.message || ''

  if (MESSAGE_KEYS[message]) return t(MESSAGE_KEYS[message])

  const domain = message.match(/\(@([^)]+)\)/)
  if (message.startsWith('Please use your university email') && domain) {
    return t('err.universityEmail', { domain: domain[1] })
  }
  if (message.startsWith('This claim was already')) return t('err.claimReviewed')

  if (status === 401) return t('err.unauthorized')
  if (status === 403) return t('err.forbidden')
  if (status === 404) return t('err.notFound')
  if (status === 409) return t('err.conflict')
  if (status >= 500) return t('err.server')
  return t('err.generic')
}
