# CloudSync API Documentation

## Authentication
All API requests require authentication using an API key. Include your key in the header:
```
Authorization: Bearer YOUR_API_KEY
```

## Base URL
```
https://api.cloudsync.io/v1
```

## Core Endpoints

### Files API
- `GET /files` - List all files in a folder
- `POST /files/upload` - Upload a new file
- `GET /files/{id}` - Retrieve file metadata
- `DELETE /files/{id}` - Delete a file
- `PUT /files/{id}` - Update file metadata

### Sync API
- `GET /sync/status` - Get current sync status
- `POST /sync/start` - Initiate manual sync
- `GET /sync/history` - Retrieve sync history
- `POST /sync/pause` - Pause syncing
- `POST /sync/resume` - Resume syncing

### Sharing API
- `POST /share` - Create share link
- `GET /share/{id}` - Get share details
- `PUT /share/{id}` - Update share permissions
- `DELETE /share/{id}` - Revoke share link

## Rate Limiting
- 1000 requests per hour for standard tier
- 10,000 requests per hour for enterprise tier
- Rate limit headers included in all responses

## Error Codes
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 429: Too Many Requests
- 500: Internal Server Error

## Webhook Support
Configure webhooks to receive real-time notifications for:
- File uploads
- Share events
- Sync completion
- Permission changes
