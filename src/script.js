// class IntegratedBlockSystem {
//     constructor() {
//         // 블록 시스템 관련
//         this.blocks = new Map();
//         this.connections = new Map();
//         this.dragState = null;
//         this.connectionState = null;
//         this.blockCounter = 0;
//         this.connectionCounter = 0;
        
//         // 캔버스 시스템 관련
//         this.canvasBackground = document.getElementById('canvas-background');
//         this.canvasContent = document.getElementById('canvas-content');
//         this.container = document.getElementById('canvas-container');
//         this.zoomLevelDisplay = document.getElementById('zoom-level');
//         this.posXDisplay = document.getElementById('pos-x');
//         this.posYDisplay = document.getElementById('pos-y');
        
//         // 캔버스 상태
//         this.scale = 1;
//         this.translateX = 0;
//         this.translateY = 0;
//         this.minScale = 0.1;
//         this.maxScale = 5;
        
//         // 드래그 상태
//         this.isCanvasDragging = false;
//         this.lastMouseX = 0;
//         this.lastMouseY = 0;
        
//         this.init();
//     }
    
//     init() {
//         this.setupEventListeners();
//         this.updateInfo();
//     }
    
//     setupEventListeners() {
//         // 템플릿 블록 드래그
//         document.querySelectorAll('.block-template').forEach(template => {
//             template.addEventListener('dragstart', (e) => {
//                 e.dataTransfer.setData('text/plain', template.dataset.type);
//             });
//             template.draggable = true;
//         });
        
//         // 캔버스 드롭
//         this.container.addEventListener('dragover', (e) => e.preventDefault());
//         this.container.addEventListener('drop', (e) => {
//             e.preventDefault();
//             const blockType = e.dataTransfer.getData('text/plain');
//             if (blockType) {
//                 const rect = this.container.getBoundingClientRect();
//                 const x = (e.clientX - rect.left - this.translateX) / this.scale;
//                 const y = (e.clientY - rect.top - this.translateY) / this.scale;
//                 this.createBlock(blockType, x, y);
//             }
//         });
        
//         // 캔버스 확대/축소
//         this.container.addEventListener('wheel', (e) => {
//             e.preventDefault();
            
//             const rect = this.container.getBoundingClientRect();
//             const mouseX = e.clientX - rect.left;
//             const mouseY = e.clientY - rect.top;
            
//             const delta = e.deltaY > 0 ? 0.9 : 1.1;
//             const newScale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * delta));
            
//             if (newScale !== this.scale) {
//                 const scaleFactor = newScale / this.scale;
//                 this.translateX = mouseX - (mouseX - this.translateX) * scaleFactor;
//                 this.translateY = mouseY - (mouseY - this.translateY) * scaleFactor;
//                 this.scale = newScale;
                
//                 this.updateTransform();
//                 this.updateInfo();
//                 this.updateAllConnections();
//             }
//         });
        
//         // 캔버스 드래그 (패닝) - 이벤트 위임 방식으로 개선
//         this.container.addEventListener('mousedown', (e) => {
//             // 블록이나 UI 요소가 아닌 빈 공간을 클릭했을 때만 캔버스 드래그 시작
//             const clickedElement = e.target;
//             const isClickOnEmptySpace = clickedElement === this.container || 
//                                         clickedElement === this.canvasBackground ||
//                                         clickedElement === this.canvasContent ||
//                                         clickedElement.classList.contains('canvas-svg');
            
//             if (e.button === 0 && isClickOnEmptySpace) {
//                 this.isCanvasDragging = true;
//                 this.lastMouseX = e.clientX;
//                 this.lastMouseY = e.clientY;
//                 this.container.classList.add('dragging');
//                 this.container.style.cursor = 'grabbing';
//                 e.preventDefault();
//             }
//         });
        
//         // 전역 마우스 이벤트
//         document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
//         document.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        
//         // 줌 버튼들
//         document.getElementById('zoom-in').addEventListener('click', () => {
//             this.zoomAt(0.5, 0.5, 1.2);
//         });
        
//         document.getElementById('zoom-out').addEventListener('click', () => {
//             this.zoomAt(0.5, 0.5, 0.8);
//         });
        
//         document.getElementById('reset-view').addEventListener('click', () => {
//             this.resetView();
//         });
        
//         // 컨텍스트 메뉴 방지
//         this.container.addEventListener('contextmenu', (e) => {
//             e.preventDefault();
//         });
//     }
    
//     createBlock(type, x, y) {
//         const blockId = `block-${++this.blockCounter}`;
//         const block = document.createElement('div');
//         block.className = `block ${type}`;
//         block.id = blockId;
//         block.style.left = `${x}px`;
//         block.style.top = `${y}px`;
//         // 블록 자체의 스케일 제거 - 이제 canvasContent와 함께 스케일됨
        
//         const templates = {
//             'input': { title: '입력 블록', desc: '데이터 입력' },
//             'process': { title: '처리 블록', desc: '데이터 처리' },
//             'output': { title: '출력 블록', desc: '결과 출력' },
//             'conv': { title: '합성곱 블록', desc: 'CNN 레이어' },
//             'dense': { title: 'Dense 블록', desc: '완전연결 레이어' },
//             'activation': { title: '활성화 블록', desc: '활성화 함수' }
//         };
        
//         const template = templates[type];
//         block.innerHTML = `
//             <div class="block-title">${template.title}</div>
//             <div class="block-desc">${template.desc}</div>
//             <div class="delete-btn">×</div>
//         `;
        
//         // 연결점 추가
//         if (type !== 'input') {
//             const inputPoint = document.createElement('div');
//             inputPoint.className = 'connection-point input';
//             inputPoint.dataset.blockId = blockId;
//             inputPoint.dataset.type = 'input';
//             block.appendChild(inputPoint);
//         }
        
//         if (type !== 'output') {
//             const outputPoint = document.createElement('div');
//             outputPoint.className = 'connection-point output';
//             outputPoint.dataset.blockId = blockId;
//             outputPoint.dataset.type = 'output';
//             block.appendChild(outputPoint);
//         }
        
//         // 이벤트 리스너
//         this.setupBlockEvents(block);
        
//         this.canvasContent.appendChild(block);
//         this.blocks.set(blockId, { element: block, type, connections: [] });
//     }
    
//     setupBlockEvents(block) {
//         // 블록 드래그
//         block.addEventListener('mousedown', (e) => {
//             if (e.target.classList.contains('connection-point') || 
//                 e.target.classList.contains('delete-btn')) return;
            
//             // 블록 드래그를 위한 상대적 오프셋 계산
//             const rect = this.container.getBoundingClientRect();
//             const mouseX = e.clientX - rect.left;
//             const mouseY = e.clientY - rect.top;
            
//             // 캔버스 좌표계에서의 마우스 위치
//             const canvasMouseX = (mouseX - this.translateX) / this.scale;
//             const canvasMouseY = (mouseY - this.translateY) / this.scale;
            
//             this.dragState = {
//                 element: block,
//                 offsetX: canvasMouseX - block.offsetLeft,
//                 offsetY: canvasMouseY - block.offsetTop
//             };
//             block.classList.add('dragging');
//             e.stopPropagation();
//         });
        
//         // 연결점 이벤트
//         block.querySelectorAll('.connection-point').forEach(point => {
//             point.addEventListener('mousedown', (e) => {
//                 e.stopPropagation();
//                 this.startConnection(point, e);
//             });
//         });
        
//         // 블록 삭제 버튼 이벤트
//         const deleteBtn = block.querySelector('.delete-btn');
//         if (deleteBtn) {
//             deleteBtn.addEventListener('click', (e) => {
//                 e.stopPropagation();
//                 this.deleteBlock(block.id);
//             });
//         }
//     }
    
//     deleteBlock(blockId) {
//         const block = this.blocks.get(blockId);
//         if (!block) return;
        
//         // 블록과 연결된 모든 연결선 삭제
//         const connectionsToDelete = [...block.connections];
//         connectionsToDelete.forEach(connectionId => {
//             this.deleteConnection(connectionId);
//         });
        
//         // DOM에서 블록 제거
//         block.element.remove();
        
//         // 블록 맵에서 제거
//         this.blocks.delete(blockId);
//     }
    
//     startConnection(point, e) {
//         if (point.dataset.type === 'input' && this.hasInputConnection(point.dataset.blockId)) {
//             return;
//         }
        
//         // 연결점의 실제 위치를 화면 좌표계에서 계산
//         const pointRect = point.getBoundingClientRect();
//         const canvasRect = this.container.getBoundingClientRect();
        
//         const startX = pointRect.left + pointRect.width/2 - canvasRect.left;
//         const startY = pointRect.top + pointRect.height/2 - canvasRect.top;
        
//         this.connectionState = {
//             sourcePoint: point,
//             startX: startX,
//             startY: startY
//         };
        
//         point.classList.add('connecting');
//         this.createTempLine(startX, startY, startX, startY);
//     }
    
//     hasInputConnection(blockId) {
//         return Array.from(this.connections.values()).some(conn => 
//             conn.target.dataset.blockId === blockId
//         );
//     }
    
//     createTempLine(x1, y1, x2, y2) {
//         const svg = document.getElementById('connectionSvg');
//         const existingTemp = svg.querySelector('.temp-line');
//         if (existingTemp) existingTemp.remove();
        
//         const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
//         path.setAttribute('class', 'temp-line');
//         path.setAttribute('d', this.createCurvePath(x1, y1, x2, y2));
//         svg.appendChild(path);
//     }
    
//     createCurvePath(x1, y1, x2, y2) {
//         // 이미 화면 좌표로 전달받음 - 추가 변환 불필요
//         const dx = x2 - x1;
//         const dy = y2 - y1;
//         const controlOffset = Math.max(50, Math.abs(dy) * 0.5);
        
//         const curvePath = `M ${x1} ${y1} C ${x1} ${y1 + controlOffset}, ${x2} ${y2 - controlOffset}, ${x2} ${y2}`;
        
//         // 화살표 계산
//         const cp2x = x2;
//         const cp2y = y2 - controlOffset;
//         const angle = Math.atan2(y2 - cp2y, x2 - cp2x);
        
//         const arrowSize = 12;
//         const arrowWidth = 9;
        
//         const tipX = x2;
//         const tipY = y2;
        
//         const baseX = x2 - Math.cos(angle) * arrowSize;
//         const baseY = y2 - Math.sin(angle) * arrowSize;
        
//         const side1X = baseX - Math.cos(angle + Math.PI/2) * arrowWidth/2;
//         const side1Y = baseY - Math.sin(angle + Math.PI/2) * arrowWidth/2;
        
//         const side2X = baseX + Math.cos(angle + Math.PI/2) * arrowWidth/2;
//         const side2Y = baseY + Math.sin(angle + Math.PI/2) * arrowWidth/2;
        
//         const trianglePath = `M ${tipX} ${tipY} L ${side1X} ${side1Y} L ${side2X} ${side2Y} Z`;
        
//         return `${curvePath} ${trianglePath}`;
//     }
    
//     handleMouseMove(e) {
//         if (this.dragState) {
//             // 현재 마우스 위치를 캔버스 좌표계로 변환
//             const rect = this.container.getBoundingClientRect();
//             const mouseX = e.clientX - rect.left;
//             const mouseY = e.clientY - rect.top;
            
//             const canvasMouseX = (mouseX - this.translateX) / this.scale;
//             const canvasMouseY = (mouseY - this.translateY) / this.scale;
            
//             // 블록의 새 위치 설정
//             const newX = canvasMouseX - this.dragState.offsetX;
//             const newY = canvasMouseY - this.dragState.offsetY;
            
//             this.dragState.element.style.left = `${newX}px`;
//             this.dragState.element.style.top = `${newY}px`;
            
//             this.updateBlockConnections(this.dragState.element.id);
//         }
        
//         if (this.connectionState) {
//             // 마우스 위치를 화면 좌표계로 계산
//             const rect = this.container.getBoundingClientRect();
//             const mouseX = e.clientX - rect.left;
//             const mouseY = e.clientY - rect.top;
            
//             this.createTempLine(
//                 this.connectionState.startX,
//                 this.connectionState.startY,
//                 mouseX,
//                 mouseY
//             );
//         }
        
//         if (this.isCanvasDragging) {
//             const deltaX = e.clientX - this.lastMouseX;
//             const deltaY = e.clientY - this.lastMouseY;
            
//             this.translateX += deltaX;
//             this.translateY += deltaY;
            
//             this.lastMouseX = e.clientX;
//             this.lastMouseY = e.clientY;
            
//             this.updateTransform();
//             this.updateInfo();
//             this.updateAllConnections();
//         }
//     }
    
//     handleMouseUp(e) {
//         if (this.dragState) {
//             this.dragState.element.classList.remove('dragging');
//             this.dragState = null;
//         }
        
//         if (this.connectionState) {
//             const targetPoint = e.target.closest('.connection-point');
//             if (targetPoint && this.canConnect(this.connectionState.sourcePoint, targetPoint)) {
//                 this.createConnection(this.connectionState.sourcePoint, targetPoint);
//             }
            
//             this.connectionState.sourcePoint.classList.remove('connecting');
//             document.querySelector('.temp-line')?.remove();
//             this.connectionState = null;
//         }
        
//         if (this.isCanvasDragging) {
//             this.isCanvasDragging = false;
//             this.container.classList.remove('dragging');
//             this.container.style.cursor = 'grab';
//         }
//     }
    
//     canConnect(source, target) {
//         if (!target || source === target) return false;
//         if (source.dataset.blockId === target.dataset.blockId) return false;
//         if (source.dataset.type === target.dataset.type) return false;
//         if (target.dataset.type === 'input' && this.hasInputConnection(target.dataset.blockId)) return false;
        
//         return true;
//     }
    
//     createConnection(source, target) {
//         const connectionId = `conn-${++this.connectionCounter}`;
//         const svg = document.getElementById('connectionSvg');
        
//         const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
//         path.setAttribute('class', 'connection-line');
//         path.setAttribute('id', connectionId);
        
//         path.addEventListener('click', () => {
//             this.deleteConnection(connectionId);
//         });
        
//         svg.appendChild(path);
        
//         this.connections.set(connectionId, {
//             source: source,
//             target: target,
//             element: path
//         });
        
//         this.updateConnection(connectionId);
        
//         this.blocks.get(source.dataset.blockId).connections.push(connectionId);
//         this.blocks.get(target.dataset.blockId).connections.push(connectionId);
//     }
    
//     updateConnection(connectionId) {
//         const connection = this.connections.get(connectionId);
//         if (!connection) return;
        
//         // 연결점들의 실제 화면 위치 가져오기
//         const sourceRect = connection.source.getBoundingClientRect();
//         const targetRect = connection.target.getBoundingClientRect();
//         const canvasRect = this.container.getBoundingClientRect();
        
//         // 화면 좌표계에서의 위치 계산
//         const x1 = sourceRect.left + sourceRect.width/2 - canvasRect.left;
//         const y1 = sourceRect.top + sourceRect.height/2 - canvasRect.top;
//         const x2 = targetRect.left + targetRect.width/2 - canvasRect.left;
//         const y2 = targetRect.top + targetRect.height/2 - canvasRect.top;
        
//         connection.element.setAttribute('d', this.createCurvePath(x1, y1, x2, y2));
//     }
    
//     updateBlockConnections(blockId) {
//         const block = this.blocks.get(blockId);
//         if (!block) return;
        
//         block.connections.forEach(connectionId => {
//             this.updateConnection(connectionId);
//         });
//     }
    
//     updateAllConnections() {
//         this.connections.forEach((connection, connectionId) => {
//             this.updateConnection(connectionId);
//         });
//     }
    
//     deleteConnection(connectionId) {
//         const connection = this.connections.get(connectionId);
//         if (!connection) return;
        
//         connection.element.remove();
        
//         const sourceBlockId = connection.source.dataset.blockId;
//         const targetBlockId = connection.target.dataset.blockId;
        
//         const sourceBlock = this.blocks.get(sourceBlockId);
//         const targetBlock = this.blocks.get(targetBlockId);
        
//         if (sourceBlock) {
//             sourceBlock.connections = sourceBlock.connections.filter(id => id !== connectionId);
//         }
//         if (targetBlock) {
//             targetBlock.connections = targetBlock.connections.filter(id => id !== connectionId);
//         }
        
//         this.connections.delete(connectionId);
//     }
    
//     zoomAt(normalizedX, normalizedY, scaleFactor) {
//         const rect = this.container.getBoundingClientRect();
//         const mouseX = rect.width * normalizedX;
//         const mouseY = rect.height * normalizedY;
        
//         const newScale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * scaleFactor));
        
//         if (newScale !== this.scale) {
//             const scaleRatio = newScale / this.scale;
//             this.translateX = mouseX - (mouseX - this.translateX) * scaleRatio;
//             this.translateY = mouseY - (mouseY - this.translateY) * scaleRatio;
//             this.scale = newScale;
            
//             this.updateTransform();
//             this.updateInfo();
//             this.updateAllConnections();
//         }
//     }
    
//     resetView() {
//         this.scale = 1;
//         this.translateX = 0;
//         this.translateY = 0;
//         this.updateTransform();
//         this.updateInfo();
//         this.updateAllConnections();
//     }
    
//     updateTransform() {
//         const bgTransformX = this.translateX;
//         const bgTransformY = this.translateY;
//         const bgScale = this.scale;
        
//         this.canvasBackground.style.transform = `translate(${bgTransformX}px, ${bgTransformY}px) scale(${bgScale})`;
        
//         const dotSize = 20 * bgScale;
//         this.canvasBackground.style.backgroundSize = `${dotSize}px ${dotSize}px`;
        
//         // canvasContent에 변환 적용 - 블록들이 함께 움직임
//         this.canvasContent.style.transform = `translate(${this.translateX}px, ${this.translateY}px) scale(${this.scale})`;
//     }
    
//     updateInfo() {
//         this.zoomLevelDisplay.textContent = Math.round(this.scale * 100) + '%';
//         this.posXDisplay.textContent = Math.round(-this.translateX);
//         this.posYDisplay.textContent = Math.round(-this.translateY);
//     }
// }

// // 시스템 초기화
// document.addEventListener('DOMContentLoaded', () => {
//     new IntegratedBlockSystem();
// });
