<!-- 에포크별 결과표시 활용 참고용 코드파일 -->
<script lang="ts">
  /* eslint-disable */

  function resultTest(data: any) {
    // 에포크별 결과 표시
    let epochDetails = "";
    for (let i = 0; i < data.loss.length; i++) {
      epochDetails += `
            에포크 ${i + 1}: 
            손실=${data.loss[i]?.toFixed(4) || "N/A"}, 
            정확도=${data.acc[i]?.toFixed(4) || "N/A"}, 
            검증손실=${data.val_loss[i]?.toFixed(4) || "N/A"}, 
            검증정확도=${data.val_acc[i]?.toFixed(4) || "N/A"}\n
            `;
    }

    const modalContent = `📈 에포크별 상세 결과:\n${epochDetails}`;

    return modalContent;
  }
</script>

<!-- 모달 내용 -->
<div class="rounded-lg border bg-gray-50 p-4">
  <pre class="text-sm whitespace-pre-wrap">{resultTest}</pre>
</div>
