<!-- 
 net_api.js 
 Fetch api test file
 수정필요
 -->

<script>
    import { env } from '$env/dynamic/public';
    const WS_URL = env.PUBLIC_WEB_SOCKET_IP || 'wss://www-dev.it41.net/ws/train';

    export const ssr = false;
    
    document.addEventListener('DOMContentLoaded', onLoaded);

    function onLoaded() {
        const button = document.getElementById('button');

        //button.addEventListener("click", fetchPostData);
    }

    // Fetch API 테스트 POSTS
    async function fetchPostData() {
        try {
            const server_test = document.getElementById('server-test');
            
            const response = await fetch(WS_URL, {
            method: "POST",
            body: JSON.stringify({
                lang: "Keras",
                data: 
                `
                {
                // 프로젝트 형식의 버전입니다. 추후에 JSON 형식이 프로덕션 환경에서 변경되면, 형식 이전할 때 사용됩니다.
                "version": 1,
                // 학습에 필요한 입력 파일입니다.
                "inputs": [
                    {
                    // 서버에 미리 업로드한 입력 파일의 고유 아이디입니다.
                    "id": 1
                    }
                ],
                // 학습 레이어 구성입니다.
                "layers": [
                    {
                    // 레이어의 고유 정수 아이디입니다. 한 프로젝트 내에서는 중복될 수 없습니다.
                    "id": 1,
                    // 레이어 종류입니다.
                    "type": "conv_2d",
                    // 부가적인 레이어 설정값입니다. 레이어 종류에 따라 없을 수 있습니다.
                    // 특정 설정값은 기본적으로 클라이언트에서 설정하지 않습니다. 설정하지 않으면 값으로 null을 제공합니다.
                    // 코드 생성기는 적절한 설정값을 구하여 학습 코드를 생성해야 합니다.
                    "options": {
                        "filters": 32,
                        "kernel_size": [
                        3,
                        3
                        ],
                        "activation": "relu"
                    }
                    },
                    {
                    "id": 2,
                    "type": "max_pooling_2d",
                    "options": {
                        "pool_size": [
                        2,
                        2
                        ]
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
                // 학습 모델 컴파일 인자입니다.
                "compile": {
                    "optimizer": "adam",
                    "loss": "sparse_categorical_crossentropy",
                    "metrics": [
                    "accuracy"
                    ]
                },
                // 학습에 필요한 인자입니다.
                "fit": {
                    "epochs": 10,
                    "batch_size": 128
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
