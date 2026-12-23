# Data Scratch Library REST API

A Flask-based REST API that exposes the functionality of the data-scratch-library, providing endpoints for various machine learning algorithms including K-Nearest Neighbors, Naive Bayes, Decision Trees, Clustering, and Neural Networks.

> Status: legacy service. The plan retires it in Phase 5. See `docs/adoption-plan.md` Section 5.

## Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the API server:
```bash
python run.py
```

The API will be available at `http://127.0.0.1:5000`

## API Endpoints

### Base Endpoints

- `GET /` - API information and available endpoints
- `GET /health` - Health check endpoint

### K-Nearest Neighbors (`/api/knn`)

#### Classify a Single Point
```http
POST /api/knn/classify
Content-Type: application/json

{
    "k": 3,
    "point": [1.0, 2.0],
    "training_data": [
        {"point": [1.1, 2.1], "label": "A"},
        {"point": [3.0, 4.0], "label": "B"}
    ]
}
```

#### Batch Classification
```http
POST /api/knn/batch_classify
Content-Type: application/json

{
    "k": 3,
    "points": [[1.0, 2.0], [3.0, 4.0]],
    "training_data": [
        {"point": [1.1, 2.1], "label": "A"},
        {"point": [3.0, 4.0], "label": "B"}
    ]
}
```

#### Algorithm Information
```http
GET /api/knn/info
```

### Naive Bayes (`/api/naive-bayes`)

#### Train Classifier
```http
POST /api/naive-bayes/train
Content-Type: application/json

{
    "training_data": [
        {"message": "buy viagra now", "is_spam": true},
        {"message": "hello friend", "is_spam": false}
    ],
    "smoothing": 0.5
}
```

#### Classify Message
```http
POST /api/naive-bayes/classify
Content-Type: application/json

{
    "message": "buy viagra now",
    "training_data": [
        {"message": "buy viagra now", "is_spam": true},
        {"message": "hello friend", "is_spam": false}
    ],
    "smoothing": 0.5
}
```

#### Batch Classification
```http
POST /api/naive-bayes/batch_classify
Content-Type: application/json

{
    "messages": ["buy viagra now", "hello friend"],
    "training_data": [
        {"message": "buy viagra now", "is_spam": true},
        {"message": "hello friend", "is_spam": false}
    ],
    "smoothing": 0.5
}
```

#### Algorithm Information
```http
GET /api/naive-bayes/info
```

### Decision Trees (`/api/decision-trees`)

#### Train Tree
```http
POST /api/decision-trees/train
Content-Type: application/json

{
    "training_data": [
        {"features": {"level": "Senior", "lang": "Java"}, "label": true},
        {"features": {"level": "Junior", "lang": "Python"}, "label": false}
    ],
    "split_candidates": ["level", "lang"]
}
```

#### Classify Instance
```http
POST /api/decision-trees/classify
Content-Type: application/json

{
    "instance": {"level": "Senior", "lang": "Java"},
    "training_data": [
        {"features": {"level": "Senior", "lang": "Java"}, "label": true},
        {"features": {"level": "Junior", "lang": "Python"}, "label": false}
    ],
    "split_candidates": ["level", "lang"]
}
```

#### Random Forest Classification
```http
POST /api/decision-trees/forest_classify
Content-Type: application/json

{
    "instance": {"level": "Senior", "lang": "Java"},
    "num_trees": 5,
    "training_data": [
        {"features": {"level": "Senior", "lang": "Java"}, "label": true},
        {"features": {"level": "Junior", "lang": "Python"}, "label": false}
    ]
}
```

#### Algorithm Information
```http
GET /api/decision-trees/info
```

### Clustering (`/api/clustering`)

#### K-Means Clustering
```http
POST /api/clustering/kmeans
Content-Type: application/json

{
    "data": [[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]],
    "k": 2,
    "max_iterations": 100,
    "initial_assignments": [0, 1, 0]
}
```

#### Analyze Clustering Quality
```http
POST /api/clustering/analyze
Content-Type: application/json

{
    "data": [[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]],
    "assignments": [0, 1, 0],
    "means": [[1.5, 2.5], [4.0, 5.0]]
}
```

#### Find Optimal K (Elbow Method)
```http
POST /api/clustering/optimal_k
Content-Type: application/json

{
    "data": [[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]],
    "max_k": 5,
    "runs_per_k": 3
}
```

#### Algorithm Information
```http
GET /api/clustering/info
```

### Neural Networks (`/api/neural-networks`)

#### Sigmoid Activation
```http
POST /api/neural-networks/sigmoid
Content-Type: application/json

{
    "x": 1.0
}
```

#### Step Function
```http
POST /api/neural-networks/step
Content-Type: application/json

{
    "x": 1.0
}
```

#### Perceptron Prediction
```http
POST /api/neural-networks/perceptron
Content-Type: application/json

{
    "weights": [0.5, -0.5],
    "bias": -0.1,
    "inputs": [1.0, 0.5]
}
```

#### Neuron Activation
```http
POST /api/neural-networks/neuron
Content-Type: application/json

{
    "weights": [0.5, -0.5],
    "inputs": [1.0, 0.5]
}
```

#### Feed Forward Propagation
```http
POST /api/neural-networks/feed_forward
Content-Type: application/json

{
    "network": [
        [[0.5, -0.5], 0.0],  # Hidden layer: [weights, bias]
        [[1.0, 1.0], 0.0]    # Output layer: [weights, bias]
    ],
    "inputs": [1.0, 1.0]
}
```

#### Backpropagation
```http
POST /api/neural-networks/backpropagation
Content-Type: application/json

{
    "network": [
        [[0.5, -0.5], 0.0],
        [[1.0, 1.0], 0.0]
    ],
    "inputs": [1.0, 1.0],
    "target": [1.0]
}
```

#### Simple Training Demo
```http
POST /api/neural-networks/simple_train
Content-Type: application/json

{
    "training_data": [
        {"inputs": [0, 0], "target": [0]},
        {"inputs": [0, 1], "target": [1]},
        {"inputs": [1, 0], "target": [1]},
        {"inputs": [1, 1], "target": [0]}
    ],
    "hidden_neurons": 2,
    "learning_rate": 0.1,
    "epochs": 100
}
```

#### Algorithm Information
```http
GET /api/neural-networks/info
```

## Response Format

All endpoints return JSON responses with the following structure:

### Success Response
```json
{
    "data": { ... },
    "message": "Operation completed successfully"
}
```

### Error Response
```json
{
    "error": "Error description",
    "status_code": 400
}
```

## Usage Examples

### Python Example with requests
```python
import requests

# KNN Classification
knn_data = {
    "k": 3,
    "point": [1.0, 2.0],
    "training_data": [
        {"point": [1.1, 2.1], "label": "A"},
        {"point": [3.0, 4.0], "label": "B"}
    ]
}

response = requests.post('http://127.0.0.1:5000/api/knn/classify', json=knn_data)
print(response.json())

# Naive Bayes Spam Detection
spam_data = {
    "message": "buy viagra now cheap pills",
    "training_data": [
        {"message": "buy viagra now", "is_spam": True},
        {"message": "hello friend", "is_spam": False}
    ]
}

response = requests.post('http://127.0.0.1:5000/api/naive-bayes/classify', json=spam_data)
print(response.json())
```

### JavaScript Example with fetch
```javascript
// KNN Classification
const knnData = {
    k: 3,
    point: [1.0, 2.0],
    training_data: [
        {point: [1.1, 2.1], label: "A"},
        {point: [3.0, 4.0], label: "B"}
    ]
};

fetch('http://127.0.0.1:5000/api/knn/classify', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
    },
    body: JSON.stringify(knnData)
})
.then(response => response.json())
.then(data => console.log(data));
```

## Configuration

Environment variables:
- `FLASK_HOST`: Server host (default: 127.0.0.1)
- `FLASK_PORT`: Server port (default: 5000)
- `FLASK_DEBUG`: Enable debug mode (default: False)

## Error Handling

The API includes comprehensive error handling for:
- Invalid JSON data
- Missing required fields
- Invalid data types
- Algorithm-specific errors
- Server errors (500)

All errors include descriptive messages to help with debugging.

## Testing

Run the test suite:
```bash
python -m pytest tests/
```

## License

This API is part of the data-scratch-library project.

> A separate short API summary is in `OPENAPI_SUMMARY.md`. This README is the single API reference.
