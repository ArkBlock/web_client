/**
 * net_api.js
 * Fetch api test file
 * 수정필요
 */

const testProject = `
{
  "version": 1,
  "inputs": [
    {
      "id": 1
    }
  ],
  "layers": [
    {
      "id": 1,
      "type": "conv2D",
      "options": {
        "filters": null,
        "kernel_size": [3, 3],
        "activation": "relu"
      }
    },
    {
      "id": 2,
      "type": "maxPooling2D",
      "options": {
        "pool_size": [2, 2]
      }
    },
    {
      "id": 3,
      "type": "flatten",
      "options": {}
    },
    {
      "id": 4,
      "type": "dense",

      "options": {
        "units": 10,
        "activation": "softmax"
      }
    }
  ],
  "compile": {
    "optimizer": "adam",
    "loss": "sparse_categorical_crossentropy",
    "metrics": ["accuracy"]
  }
}
`

/**
 * Fetch API 테스트 POSTS
 */
export const testRun = async () => {
  try {
    const response = await fetch("https://api-dev.bit41.net/test/run", {
      method: "POST",
      body: JSON.stringify({
        lang: "Keras",
        data: testProject
      }),
      headers: {
        "Content-type": "application/json; charset=UTF-8"
      }
    });
    
    const data = await response.json();

    return data;
  } catch (error) {
    console.error("POST 실패: ", error);
  }
};
