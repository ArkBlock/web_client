<!-- 
 net_api.js 
 Fetch api test file
 수정필요
 -->

<script>
    document.addEventListener('DOMContentLoaded', onLoaded);

    function onLoaded() {
        const button = document.getElementById('button');

        //button.addEventListener("click", fetchPostData);
    }

    // Fetch API 테스트 POSTS
    async function fetchPostData() {
        try {
            const server_test = document.getElementById('server-test');
            
            const response = await fetch("https://api-dev.bit41.net/test/run", {
            method: "POST",
            body: JSON.stringify({
                lang: "Keras",
                data: 
                `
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
                `,
            }),
            headers: {
            'Content-type': 'application/json; charset=UTF-8',
            },
        })
            const data = await response.json();
            console.log(JSON.stringify(data));

            //server_test.innerHTML= ` <p>출력결과: ${JSON.stringify(data.code).replaceAll("\\n", "<br>").replaceAll('\\"', '"')}</p> `;
        }
        catch(error) {
            console.error("POST 실패: ", error);
        }
    }
</script>
