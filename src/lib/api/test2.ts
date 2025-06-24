<!DOCTYPE html>
<html lang="ko", "ts">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>딥러닝 블록 코딩 & 학습 모니터링</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            padding: 20px;
        }

        .main-container {
            display: flex;
            gap: 20px;
            height: calc(100vh - 40px);
        }

        .sidebar {
            background: white;
            border-radius: 15px;
            padding: 20px;
            width: 280px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow-y: auto;
        }

        .canvas-container {
            flex: 1;
            background: white;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            position: relative;
            overflow: hidden;
        }

        .monitoring-container {
            background: white;
            border-radius: 15px;
            padding: 20px;
            width: 350px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow-y: auto;
        }

        h1, h2, h3 {
            color: #333;
            margin-bottom: 15px;
        }

        h1 {
            text-align: center;
            background: linear-gradient(45deg, #667eea, #764ba2);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            font-size: 1.8em;
        }

        /* 블록 라이브러리 스타일 */
        .block-library h2 {
            font-size: 1.2em;
            margin-bottom: 20px;
            text-align: center;
        }

        .block-template {
            background: linear-gradient(45deg, #f8f9fa, #e9ecef);
            border: 2px solid #dee2e6;
            border-radius: 10px;
            padding: 15px;
            margin-bottom: 15px;
            cursor: grab;
            transition: all 0.3s ease;
            user-select: none;
        }

        .block-template:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            border-color: #667eea;
        }

        .block-template:active {
            cursor: grabbing;
        }

        .block-template.input { border-left: 5px solid #28a745; }
        .block-template.conv { border-left: 5px solid #007bff; }
        .block-template.dense { border-left: 5px solid #ffc107; }
        .block-template.activation { border-left: 5px solid #dc3545; }
        .block-template.output { border-left: 5px solid #6f42c1; }

        .block-title {
            font-weight: bold;
            font-size: 1.1em;
            margin-bottom: 5px;
            color: #495057;
        }

        .block-desc {
            font-size: 0.9em;
            color: #6c757d;
        }

        /* 캔버스 스타일 */
        .canvas {
            width: 100%;
            height: 100%;
            position: relative;
            background: 
                radial-gradient(circle at 20px 20px, #e9ecef 2px, transparent 2px),
                radial-gradient(circle at 60px 60px, #e9ecef 1px, transparent 1px);
            background-size: 40px 40px, 20px 20px;
            cursor: move;
        }

        .canvas-block {
            position: absolute;
            background: white;
            border: 2px solid #dee2e6;
            border-radius: 10px;
            padding: 15px;
            min-width: 150px;
            cursor: move;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            user-select: none;
        }

        .canvas-block:hover {
            border-color: #667eea;
        }

        .canvas-block.selected {
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.2);
        }

        .canvas-block .delete-btn {
            position: absolute;
            top: -10px;
            right: -10px;
            background: #dc3545;
            color: white;
            border: none;
            border-radius: 50%;
            width: 25px;
            height: 25px;
            cursor: pointer;
            opacity: 0;
            transition: opacity 0.3s ease;
        }

        .canvas-block:hover .delete-btn {
            opacity: 1;
        }

        .connection-point {
            position: absolute;
            width: 12px;
            height: 12px;
            background: #667eea;
            border: 2px solid white;
            border-radius: 50%;
            cursor: crosshair;
        }

        .connection-point.input {
            left: -6px;
            top: 50%;
            transform: translateY(-50%);
        }

        .connection-point.output {
            right: -6px;
            top: 50%;
            transform: translateY(-50%);
        }

        /* 모니터링 패널 스타일 */
        .status-section {
            background: #f8f9fa;
            border-radius: 10px;
            padding: 15px;
            margin-bottom: 15px;
            border-left: 4px solid #667eea;
        }

        .control-section {
            margin-bottom: 20px;
        }

        button {
            background: linear-gradient(45deg, #667eea, #764ba2);
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 20px;
            cursor: pointer;
            font-size: 14px;
            font-weight: bold;
            transition: all 0.3s ease;
            margin: 5px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        button:hover {
            transform: translateY(-1px);
            box-shadow: 0 5px 15px rgba(102, 126, 234, 0.3);
        }

        button:disabled {
            background: #ccc;
            cursor: not-allowed;
            transform: none;
            box-shadow: none;
        }

        button.danger {
            background: linear-gradient(45deg, #dc3545, #c82333);
        }

        button.success {
            background: linear-gradient(45deg, #28a745, #1e7e34);
        }

        .progress-section {
            background: #f8f9fa;
            border-radius: 10px;
            padding: 15px;
            margin-bottom: 15px;
        }

        .progress-bar {
            background: #e0e0e0;
            border-radius: 10px;
            height: 8px;
            margin: 8px 0;
            overflow: hidden;
        }

        .progress-fill {
            background: linear-gradient(45deg, #667eea, #764ba2);
            height: 100%;
            border-radius: 10px;
            transition: width 0.3s ease;
            position: relative;
        }

        .progress-fill::after {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
            animation: shimmer 2s infinite;
        }

        @keyframes shimmer {
            0% { left: -100%; }
            100% { left: 100%; }
        }

        .metrics-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            margin-top: 10px;
        }

        .metric-card {
            background: white;
            padding: 10px;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .metric-value {
            font-size: 1.2em;
            font-weight: bold;
            color: #667eea;
            margin-bottom: 3px;
        }

        .metric-label {
            color: #666;
            font-size: 0.8em;
        }

        .log-section {
            background: #2d3748;
            color: #e2e8f0;
            border-radius: 10px;
            padding: 15px;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            height: 200px;
            overflow-y: auto;
            margin-top: 15px;
        }

        .log-entry {
            margin-bottom: 3px;
            padding: 3px;
            border-radius: 3px;
        }

        .log-info { background: rgba(66, 153, 225, 0.1); }
        .log-success { background: rgba(72, 187, 120, 0.1); }
        .log-warning { background: rgba(236, 201, 75, 0.1); }
        .log-error { background: rgba(245, 101, 101, 0.1); }

        .status-connected { color: #48bb78; }
        .status-disconnected { color: #f56565; }
        .status-connecting { color: #ed8936; }

        .canvas-tools {
            position: absolute;
            top: 15px;
            right: 15px;
            display: flex;
            gap: 10px;
            z-index: 100;
        }

        .tool-btn {
            background: rgba(255,255,255,0.9);
            border: 1px solid #ddd;
            border-radius: 8px;
            padding: 8px 12px;
            cursor: pointer;
            font-size: 12px;
            transition: all 0.3s ease;
        }

        .tool-btn:hover {
            background: white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .block-options {
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid #eee;
        }

        .option-group {
            margin-bottom: 8px;
        }

        .option-label {
            font-size: 0.8em;
            color: #666;
            margin-bottom: 3px;
        }

        .option-input {
            width: 100%;
            padding: 4px 8px;
            border: 1px solid #ddd;
            border-radius: 4px;
            font-size: 0.8em;
        }

        .option-select {
            width: 100%;
            padding: 4px 8px;
            border: 1px solid #ddd;
            border-radius: 4px;
            font-size: 0.8em;
        }

        .block-connections {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 8px;
            font-size: 0.7em;
            color: #999;
        }

        @media (max-width: 1200px) {
            .main-container {
                flex-direction: column;
                height: auto;
            }
            
            .sidebar, .monitoring-container {
                width: 100%;
            }
            
            .canvas-container {
                height: 400px;
            }
        }
    </style>
</head>
<body>
    <div class="main-container">
        <!-- 블록 라이브러리 사이드바 -->
        <div class="sidebar">
            <div class="block-library">
                <h2>🧩 블록 라이브러리</h2>
                
                <div class="block-template input" data-type="input">
                    <div class="block-title">📥 입력 블록</div>
                    <div class="block-desc">데이터셋을 입력받습니다</div>
                </div>
                
                <div class="block-template conv" data-type="conv_2d">
                    <div class="block-title">🔍 합성곱 블록</div>
                    <div class="block-desc">Conv2D 레이어</div>
                </div>
                
                <div class="block-template" data-type="max_pooling_2d">
                    <div class="block-title">📉 맥스풀링 블록</div>
                    <div class="block-desc">MaxPooling2D 레이어</div>
                </div>
                
                <div class="block-template" data-type="flatten">
                    <div class="block-title">📏 평탄화 블록</div>
                    <div class="block-desc">Flatten 레이어</div>
                </div>
                
                <div class="block-template dense" data-type="dense">
                    <div class="block-title">🔗 Dense 블록</div>
                    <div class="block-desc">완전연결 레이어</div>
                </div>
            </div>
            
            <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">
                <h3 style="font-size: 1em; margin-bottom: 10px;">🛠️ 모델 설정</h3>
                
                <div class="option-group">
                    <div class="option-label">Optimizer:</div>
                    <select id="optimizer-select" class="option-select">
                        <option value="adam">Adam</option>
                        <option value="sgd">SGD</option>
                        <option value="rmsprop">RMSprop</option>
                    </select>
                </div>
                
                <div class="option-group">
                    <div class="option-label">Loss Function:</div>
                    <select id="loss-select" class="option-select">
                        <option value="sparse_categorical_crossentropy">Sparse Categorical Crossentropy</option>
                        <option value="categorical_crossentropy">Categorical Crossentropy</option>
                        <option value="binary_crossentropy">Binary Crossentropy</option>
                        <option value="mse">Mean Squared Error</option>
                    </select>
                </div>
                
                <div class="option-group">
                    <div class="option-label">Metrics:</div>
                    <select id="metrics-select" class="option-select">
                        <option value="accuracy">Accuracy</option>
                        <option value="precision">Precision</option>
                        <option value="recall">Recall</option>
                    </select>
                </div>
                
                <div class="option-group">
                    <div class="option-label">Epochs:</div>
                    <input type="number" id="epochs-input" class="option-input" value="10" min="1" max="1000">
                </div>
                
                <div class="option-group">
                    <div class="option-label">Batch Size:</div>
                    <input type="number" id="batch-size-input" class="option-input" value="128" min="1" max="512">
                </div>
            </div>
        </div>

        <!-- 메인 캔버스 -->
        <div class="canvas-container">
            <div class="canvas-tools">
                <button class="tool-btn" onclick="clearCanvas()">🗑️ 전체 삭제</button>
                <button class="tool-btn" onclick="generateCode()">🔄 코드 생성</button>
                <button class="tool-btn success" onclick="startTraining()" id="train-btn">🚀 학습 시작</button>
            </div>
            
            <div class="canvas" id="canvas" ondrop="drop(event)" ondragover="allowDrop(event)">
                <!-- 드롭된 블록들이 여기에 추가됩니다 -->
            </div>
            
            <svg id="connections-svg" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1;">
                <!-- 연결선들이 여기에 그려집니다 -->
            </svg>
        </div>

        <!-- 모니터링 패널 -->
        <div class="monitoring-container">
            <h1>📊 학습 모니터링</h1>
            
            <div class="status-section">
                <h3>연결 상태: <span id="connection-status" class="status-disconnected">연결 끊김</span></h3>
                <p style="font-size: 0.9em; margin-top: 5px;">Run ID: <span id="run-id">없음</span></p>
            </div>

            <div class="control-section">
                <button id="connect-btn" onclick="connectWebSocket()">🔌 연결 시작</button>
                <button id="disconnect-btn" onclick="disconnectWebSocket()" disabled>❌ 연결 종료</button>
            </div>
            
            <div class="progress-section">
                <h3 style="font-size: 1.1em;">📈 학습 진행도</h3>
                
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                    <span style="font-size: 0.9em;"><strong>에포크:</strong> <span id="current-epoch">-</span>/<span id="total-epochs">-</span></span>
                    <span style="font-size: 0.9em;"><strong>배치:</strong> <span id="current-batch">-</span>/<span id="total-batches">-</span></span>
                </div>
                
                <div class="progress-bar">
                    <div class="progress-fill" id="epoch-progress" style="width: 0%"></div>
                </div>
                
                <div style="text-align: center; margin: 10px 0; font-size: 0.9em;">
                    <strong id="progress-text">대기 중...</strong>
                </div>

                <div class="metrics-grid">
                    <div class="metric-card">
                        <div class="metric-value" id="loss-value">-</div>
                        <div class="metric-label">훈련 손실</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" id="acc-value">-</div>
                        <div class="metric-label">훈련 정확도</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" id="val-loss-value">-</div>
                        <div class="metric-label">검증 손실</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" id="val-acc-value">-</div>
                        <div class="metric-label">검증 정확도</div>
                    </div>
                </div>
            </div>
            
            <div class="log-section" id="log-container">
                <div class="log-entry log-info">시스템 준비 완료</div>
            </div>
        </div>
    </div>

    <script>
        // 전역 변수들
        let socket = null;
        let runId = null;
        let initTimer = null;
        let blockCounter = 0;
        let selectedBlock = null;
        let blocks = [];
        let connections = [];
        let isConnecting = false;

        // 웹소켓 서버 URL
        const WS_SERVER_URL = 'wss://api-dev.bit41.net';

        // 블록 템플릿 설정 (문서 기준으로 업데이트)
        const blockTemplates = {
            input: {
                title: '📥 입력',
                options: {
                    dataset_id: { type: 'number', default: 1, label: '데이터셋 ID' }
                }
            },
            conv_2d: {
                title: '🔍 Conv2D',
                options: {
                    filters: { type: 'number', default: 32, label: '필터 수' },
                    kernel_size: { type: 'text', default: '3,3', label: '커널 크기' },
                    strides: { type: 'text', default: '1,1', label: '스트라이드' },
                    padding: { type: 'select', default: 'valid', options: ['valid', 'same'], label: '패딩' },
                    activation: { type: 'select', default: 'relu', options: ['relu', 'sigmoid', 'tanh', 'softmax', 'none'], label: '활성화 함수' }
                }
            },
            max_pooling_2d: {
                title: '📉 MaxPool2D',
                options: {
                    pool_size: { type: 'text', default: '2,2', label: '풀 크기' },
                    strides: { type: 'text', default: '2,2', label: '스트라이드' },
                    padding: { type: 'select', default: 'valid', options: ['valid', 'same'], label: '패딩' }
                }
            },
            flatten: {
                title: '📏 Flatten',
                options: {}
            },
            dense: {
                title: '🔗 Dense',
                options: {
                    units: { type: 'number', default: 128, label: '뉴런 수' },
                    activation: { type: 'select', default: 'relu', options: ['relu', 'sigmoid', 'tanh', 'softmax', 'linear', 'none'], label: '활성화 함수' }
                }
            }
        };

        // 초기화
        document.addEventListener('DOMContentLoaded', function() {
            initDragAndDrop();
            addLog('블록 코딩 시스템 준비 완료', 'info');
        });

        // 드래그 앤 드롭 초기화
        function initDragAndDrop() {
            const templates = document.querySelectorAll('.block-template');
            templates.forEach(template => {
                template.draggable = true;
                template.addEventListener('dragstart', handleDragStart);
            });
        }

        // 드래그 시작
        function handleDragStart(e) {
            e.dataTransfer.setData('text/plain', e.target.dataset.type);
        }

        // 드롭 허용
        function allowDrop(e) {
            e.preventDefault();
        }

        // 드롭 처리
        function drop(e) {
            e.preventDefault();
            const blockType = e.dataTransfer.getData('text/plain');
            const canvas = document.getElementById('canvas');
            const rect = canvas.getBoundingClientRect();
            
            const x = e.clientX - rect.left - 75; // 블록 중심 조정
            const y = e.clientY - rect.top - 50;
            
            createBlock(blockType, x, y);
        }

        // 블록 생성
        function createBlock(type, x, y) {
            const template = blockTemplates[type];
            if (!template) return;
            
            const blockId = ++blockCounter;
            const block = {
                id: blockId,
                type: type,
                x: x,
                y: y,
                options: {}
            };
            
            // 기본 옵션 설정
            Object.keys(template.options).forEach(key => {
                block.options[key] = template.options[key].default;
            });
            
            blocks.push(block);
            renderBlock(block);
            addLog(`${template.title} 블록이 추가되었습니다`, 'info');
        }

        // 블록 렌더링
        function renderBlock(block) {
            const template = blockTemplates[block.type];
            const canvas = document.getElementById('canvas');
            
            const blockElement = document.createElement('div');
            blockElement.className = 'canvas-block';
            blockElement.id = `block-${block.id}`;
            blockElement.style.left = block.x + 'px';
            blockElement.style.top = block.y + 'px';
            
            let optionsHtml = '';
            Object.keys(template.options).forEach(key => {
                const option = template.options[key];
                const value = block.options[key];
                
                optionsHtml += `<div class="option-group">`;
                optionsHtml += `<div class="option-label">${option.label}:</div>`;
                
                if (option.type === 'select') {
                    optionsHtml += `<select class="option-select" onchange="updateBlockOption(${block.id}, '${key}', this.value)">`;
                    option.options.forEach(opt => {
                        optionsHtml += `<option value="${opt}" ${opt === value ? 'selected' : ''}>${opt}</option>`;
                    });
                    optionsHtml += `</select>`;
                } else if (option.type === 'number') {
                    const step = option.step || 1;
                    const min = option.min !== undefined ? option.min : '';
                    const max = option.max !== undefined ? option.max : '';
                    optionsHtml += `<input type="number" class="option-input" value="${value}" 
                                   step="${step}" min="${min}" max="${max}"
                                   onchange="updateBlockOption(${block.id}, '${key}', this.value)">`;
                } else {
                    optionsHtml += `<input type="text" class="option-input" value="${value}" 
                                   onchange="updateBlockOption(${block.id}, '${key}', this.value)">`;
                }
                
                optionsHtml += `</div>`;
            });
            
            blockElement.innerHTML = `
                <button class="delete-btn" onclick="deleteBlock(${block.id})">×</button>
                <div class="block-title">${template.title}</div>
                ${Object.keys(template.options).length > 0 ? `<div class="block-options">${optionsHtml}</div>` : ''}
                <div class="block-connections">
                    <span>입력</span>
                    <span>출력</span>
                </div>
                <div class="connection-point input" onclick="connectBlocks(${block.id}, 'input')"></div>
                <div class="connection-point output" onclick="connectBlocks(${block.id}, 'output')"></div>
            `;
            
            // 드래그 기능 추가
            makeDraggable(blockElement, block);
            
            canvas.appendChild(blockElement);
        }

        // 블록 옵션 업데이트
        function updateBlockOption(blockId, key, value) {
            const block = blocks.find(b => b.id === blockId);
            if (block) {
                block.options[key] = value;
                addLog(`블록 ${blockId}의 ${key} 옵션이 ${value}로 변경되었습니다`, 'info');
            }
        }

        // 블록 삭제
        function deleteBlock(blockId) {
            blocks = blocks.filter(b => b.id !== blockId);
            connections = connections.filter(c => c.from !== blockId && c.to !== blockId);
            
            const blockElement = document.getElementById(`block-${blockId}`);
            if (blockElement) {
                blockElement.remove();
            }
            
            renderConnections();
            addLog(`블록 ${blockId}가 삭제되었습니다`, 'warning');
        }

        // 전체 캔버스 삭제
        function clearCanvas() {
            if (confirm('모든 블록을 삭제하시겠습니까?')) {
                blocks = [];
                connections = [];
                blockCounter = 0;
                
                const canvas = document.getElementById('canvas');
                const canvasBlocks = canvas.querySelectorAll('.canvas-block');
                canvasBlocks.forEach(block => block.remove());
                
                renderConnections();
                addLog('모든 블록이 삭제되었습니다', 'warning');
            }
        }

        // 블록 드래그 기능
        function makeDraggable(element, block) {
            let isDragging = false;
            let startX, startY, initialX, initialY;
            
            element.addEventListener('mousedown', (e) => {
                if (e.target.classList.contains('delete-btn') || 
                    e.target.classList.contains('option-input') ||
                    e.target.classList.contains('option-select') ||
                    e.target.classList.contains('connection-point')) {
                    return;
                }
                
                isDragging = true;
                startX = e.clientX;
                startY = e.clientY;
                initialX = block.x;
                initialY = block.y;
                
                element.classList.add('selected');
                selectedBlock = block;
            });
            
            document.addEventListener('mousemove', (e) => {
                if (!isDragging) return;
                
                e.preventDefault();
                const deltaX = e.clientX - startX;
                const deltaY = e.clientY - startY;
                
                block.x = initialX + deltaX;
                block.y = initialY + deltaY;
                
                element.style.left = block.x + 'px';
                element.style.top = block.y + 'px';
                
                renderConnections();
            });
            
            document.addEventListener('mouseup', () => {
                if (isDragging) {
                    isDragging = false;
                    element.classList.remove('selected');
                }
            });
        }

        // 연결 렌더링 (현재는 기본 구현)
        function renderConnections() {
            const svg = document.getElementById('connections-svg');
            svg.innerHTML = '';
            
            connections.forEach(connection => {
                const fromBlock = blocks.find(b => b.id === connection.from);
                const toBlock = blocks.find(b => b.id === connection.to);
                
                if (fromBlock && toBlock) {
                    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                    line.setAttribute('x1', fromBlock.x + 150);
                    line.setAttribute('y1', fromBlock.y + 50);
                    line.setAttribute('x2', toBlock.x);
                    line.setAttribute('y2', toBlock.y + 50);
                    line.setAttribute('stroke', '#667eea');
                    line.setAttribute('stroke-width', '2');
                    line.setAttribute('marker-end', 'url(#arrowhead)');
                    
                    svg.appendChild(line);
                }
            });
        }

        // 블록 코드 생성 (새로운 JSON 구조에 맞게 수정)
        function generateCode() {
            if (blocks.length === 0) {
                addLog('생성할 블록이 없습니다', 'error');
                return;
            }
            
            const inputBlocks = blocks.filter(b => b.type === 'input');
            const layerBlocks = blocks.filter(b => b.type !== 'input');
            
            if (inputBlocks.length === 0) {
                addLog('입력 블록이 필요합니다', 'error');
                return;
            }
            
            if (layerBlocks.length === 0) {
                addLog('최소 하나의 레이어 블록이 필요합니다', 'error');
                return;
            }
            
            // JSON 구조 생성 (문서 기준)
            const codeJson = {
                version: 1,
                inputs: inputBlocks.map(block => ({
                    id: parseInt(block.options.dataset_id) || 1
                })),
                layers: layerBlocks.map(block => {
                    const layer = {
                        id: block.id,
                        type: block.type,
                        options: {}
                    };
                    
                    // 각 레이어 타입별 옵션 처리
                    Object.keys(block.options).forEach(key => {
                        let value = block.options[key];
                        
                        // 리스트 형태 옵션 처리
                        if (['kernel_size', 'pool_size', 'strides'].includes(key)) {
                            if (typeof value === 'string' && value.includes(',')) {
                                value = value.split(',').map(s => parseInt(s.trim()));
                            } else if (typeof value === 'string') {
                                const num = parseInt(value);
                                value = isNaN(num) ? null : [num, num];
                            }
                        }
                        
                        // 숫자 타입 처리
                        if (['filters', 'units'].includes(key)) {
                            value = parseInt(value) || null;
                        }
                        
                        // activation이 'none'이면 null로 처리
                        if (key === 'activation' && value === 'none') {
                            value = null;
                        }
                        
                        layer.options[key] = value;
                    });
                    
                    return layer;
                }),
                compile: {
                    optimizer: document.getElementById('optimizer-select').value,
                    loss: document.getElementById('loss-select').value,
                    metrics: [document.getElementById('metrics-select').value]
                },
                fit: {
                    epochs: parseInt(document.getElementById('epochs-input').value) || 10,
                    batch_size: parseInt(document.getElementById('batch-size-input').value) || 128
                }
            };
            
            addLog('코드 생성 완료', 'success');
            addLog(`입력 수: ${codeJson.inputs.length}`, 'info');
            addLog(`레이어 수: ${codeJson.layers.length}`, 'info');
            addLog(`에포크: ${codeJson.fit.epochs}, 배치 크기: ${codeJson.fit.batch_size}`, 'info');
            
            // 생성된 JSON을 로그에 출력 (디버깅용)
            console.log('Generated JSON:', JSON.stringify(codeJson, null, 2));
            
            return codeJson;
        }

        // 학습 시작
        function startTraining() {
            const codeJson = generateCode();
            if (!codeJson) return;
            
            if (!socket || socket.readyState !== WebSocket.OPEN) {
                addLog('먼저 서버에 연결해주세요', 'error');
                return;
            }
            
            const initPacket = {
                id: 'Init',
                code_lang: 'Keras',
                code: JSON.stringify(codeJson)
            };
            
            socket.send(JSON.stringify(initPacket));
            addLog('학습 시작 요청을 보냈습니다', 'success');
            
            document.getElementById('train-btn').disabled = true;
            document.getElementById('train-btn').textContent = '🔄 학습 중...';
        }

        // 웹소켓 연결
        function connectWebSocket() {
            if (isConnecting) return;
            
            try {
                isConnecting = true;
                addLog(`서버 연결 시도: ${WS_SERVER_URL}`, 'info');
                socket = new WebSocket(WS_SERVER_URL);
                updateStatus('연결 중');
                updateButtons(true);

                // 30초 타이머 시작
                initTimer = setTimeout(() => {
                    if (socket && socket.readyState !== WebSocket.CLOSED) {
                        addLog('30초 내에 Init 패킷을 보내지 못했습니다. 연결을 종료합니다.', 'error');
                        socket.close();
                    }
                }, 30000);

                socket.onopen = function(event) {
                    isConnecting = false;
                    updateStatus('연결됨');
                    addLog('웹소켓 연결 성공', 'success');
                    addLog('학습을 시작하려면 "🚀 학습 시작" 버튼을 클릭하세요', 'info');
                };

                socket.onmessage = function(event) {
                    try {
                        const data = JSON.parse(event.data);
                        handleMessage(data);
                    } catch (error) {
                        addLog(`메시지 파싱 오류: ${error.message}`, 'error');
                        console.error('Message parsing error:', error, 'Raw data:', event.data);
                    }
                };

                socket.onclose = function(event) {
                    isConnecting = false;
                    updateStatus('연결 끊김');
                    updateButtons(false);
                    if (initTimer) {
                        clearTimeout(initTimer);
                        initTimer = null;
                    }
                    
                    let closeReason = '';
                    if (event.code === 1000) {
                        closeReason = '정상 종료';
                    } else if (event.code === 1001) {
                        closeReason = '페이지 이동 또는 새로고침';
                    } else if (event.code === 1006) {
                        closeReason = '비정상 종료 (서버 연결 실패)';
                    } else {
                        closeReason = `종료 코드: ${event.code}`;
                    }
                    
                    addLog(`웹소켓 연결 종료 - ${closeReason}`, 'warning');
                    if (event.reason) {
                        addLog(`종료 사유: ${event.reason}`, 'warning');
                    }
                    
                    document.getElementById('run-id').textContent = '없음';
                    runId = null;
                    
                    // 학습 버튼 상태 복원
                    document.getElementById('train-btn').disabled = false;
                    document.getElementById('train-btn').textContent = '🚀 학습 시작';
                };

                socket.onerror = function(error) {
                    isConnecting = false;
                    addLog('웹소켓 연결 오류가 발생했습니다', 'error');
                    addLog('서버 상태 또는 네트워크 연결을 확인해주세요', 'error');
                    console.error('WebSocket error:', error);
                    updateButtons(false);
                };

            } catch (error) {
                isConnecting = false;
                addLog(`연결 초기화 오류: ${error.message}`, 'error');
                console.error('Connection initialization error:', error);
                updateButtons(false);
            }
        }

        // 웹소켓 연결 해제
        function disconnectWebSocket() {
            if (socket) {
                socket.close();
                socket = null;
            }
        }

        // 메시지 처리
        function handleMessage(data) {
            switch (data.id) {
                case 'InitAck':
                    handleInitAck(data);
                    break;
                case 'ProgressAck':
                    handleProgressAck(data);
                    break;
                case 'EndAck':
                    handleEndAck(data);
                    break;
                default:
                    addLog(`알 수 없는 패킷: ${data.id}`, 'warning');
            }
        }

        // InitAck 처리
        function handleInitAck(data) {
            runId = data.run_id;
            document.getElementById('run-id').textContent = runId;
            addLog(`학습 초기화 완료 (Run ID: ${runId})`, 'success');
            
            if (initTimer) {
                clearTimeout(initTimer);
                initTimer = null;
            }
        }

        // ProgressAck 처리
        function handleProgressAck(data) {
            updateProgress(data);
            
            const currentEpoch = data.epochs;
            const totalEpochs = data.total_epochs;
            const currentBatch = data.batches[currentEpoch - 1] || 0;
            const totalBatches = data.total_batches;
            
            addLog(`에포크 ${currentEpoch}/${totalEpochs}, 배치 ${currentBatch}/${totalBatches}`, 'info');
        }

        // EndAck 처리
        function handleEndAck(data) {
            addLog(`학습 완료! 총 소요시간: ${data.duration}ms`, 'success');
            addLog(`최종 훈련 정확도: ${(data.acc[data.acc.length - 1] * 100).toFixed(2)}%`, 'success');
            addLog(`최종 검증 정확도: ${(data.val_acc[data.val_acc.length - 1] * 100).toFixed(2)}%`, 'success');
            
            // 학습 버튼 상태 복원
            document.getElementById('train-btn').disabled = false;
            document.getElementById('train-btn').textContent = '🚀 학습 시작';
            
            // 최종 메트릭 업데이트
            updateFinalMetrics(data);
        }

        // 최종 메트릭 업데이트
        function updateFinalMetrics(data) {
            const finalIndex = data.loss.length - 1;
            
            document.getElementById('loss-value').textContent = data.loss[finalIndex].toFixed(4);
            document.getElementById('acc-value').textContent = (data.acc[finalIndex] * 100).toFixed(2) + '%';
            document.getElementById('val-loss-value').textContent = data.val_loss[finalIndex].toFixed(4);
            document.getElementById('val-acc-value').textContent = (data.val_acc[finalIndex] * 100).toFixed(2) + '%';
            
            document.getElementById('progress-text').textContent = '학습 완료!';
            document.getElementById('epoch-progress').style.width = '100%';
        }

        // 진행도 업데이트
        function updateProgress(data) {
            const currentEpoch = data.epochs;
            const totalEpochs = data.total_epochs;
            const epochProgress = (currentEpoch / totalEpochs) * 100;

            document.getElementById('current-epoch').textContent = currentEpoch;
            document.getElementById('total-epochs').textContent = totalEpochs;
            document.getElementById('epoch-progress').style.width = epochProgress + '%';

            // 배치 진행도
            const currentBatch = data.batches[currentEpoch - 1] || 0;
            const totalBatches = data.total_batches;

            document.getElementById('current-batch').textContent = currentBatch;
            document.getElementById('total-batches').textContent = totalBatches;

            // 메트릭 업데이트
            const currentIndex = currentEpoch - 1;
            if (data.loss[currentIndex] !== null) {
                document.getElementById('loss-value').textContent = data.loss[currentIndex].toFixed(4);
            }
            if (data.acc[currentIndex] !== null) {
                document.getElementById('acc-value').textContent = (data.acc[currentIndex] * 100).toFixed(2) + '%';
            }
            if (data.val_loss[currentIndex] !== null) {
                document.getElementById('val-loss-value').textContent = data.val_loss[currentIndex].toFixed(4);
            }
            if (data.val_acc[currentIndex] !== null) {
                document.getElementById('val-acc-value').textContent = (data.val_acc[currentIndex] * 100).toFixed(2) + '%';
            }

            // 진행도 텍스트
            document.getElementById('progress-text').textContent = 
                `에포크 ${currentEpoch}/${totalEpochs} (${epochProgress.toFixed(1)}%)`;
        }

        // 상태 업데이트
        function updateStatus(status) {
            const statusElement = document.getElementById('connection-status');
            statusElement.textContent = status;
            
            if (status === '연결됨') {
                statusElement.className = 'status-connected';
            } else if (status === '연결 중') {
                statusElement.className = 'status-connecting';
            } else {
                statusElement.className = 'status-disconnected';
            }
        }

        // 버튼 상태 업데이트
        function updateButtons(connected) {
            document.getElementById('connect-btn').disabled = connected;
            document.getElementById('disconnect-btn').disabled = !connected;
        }

        // 로그 추가
        function addLog(message, type = 'info') {
            const logContainer = document.getElementById('log-container');
            const timestamp = new Date().toLocaleTimeString();
            const logEntry = document.createElement('div');
            logEntry.className = `log-entry log-${type}`;
            logEntry.textContent = `[${timestamp}] ${message}`;
            logContainer.appendChild(logEntry);
            logContainer.scrollTop = logContainer.scrollHeight;
        }
    </script>
</body>
</html>