param(
    [ValidateRange(1024, 65535)]
    [int]$Port = 18080
)
$ErrorActionPreference = 'Stop'
$base = "http://127.0.0.1:$Port"
function Assert-Passed([bool]$condition, [string]$label) {
    if (-not $condition) { throw "FAILED $label" }
    Write-Output "PASS $label"
}
function Call-Api([string]$method, [string]$path, $session, $body, [int]$status) {
    $options = @{TimeoutSec=6; Method=$method; SkipHttpErrorCheck=$true}
    if ($session) { $options.WebSession = $session }
    if ($null -ne $body) {
        $options.Body = $body | ConvertTo-Json -Depth 9 -Compress
        $options.ContentType = 'application/json; charset=utf-8'
    }
    $response = Invoke-WebRequest ($base+$path) @options
    if ($response.StatusCode -ne $status) { throw "$method ${path}: expected $status, got $($response.StatusCode) $($response.Content)" }
    if ($response.Content -and $response.Headers['Content-Type'][0] -like 'application/json*') {
        return ConvertFrom-Json -InputObject $response.Content -Depth 45
    }
    return $response
}
$learner = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$other = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$stamp = ([Guid]::NewGuid().ToString('N')).Substring(0,10)
$password = 'G7' + [Guid]::NewGuid().ToString('N')
$email = "platform-$stamp@komorebi.test"
$null = Call-Api POST '/api/v1/auth/register' $learner @{email=$email;fullName='Kiểm thử nền tảng';password=$password} 201
$null = Call-Api POST '/api/v1/auth/register' $other @{email="other-$stamp@komorebi.test";fullName='Kiểm thử phân quyền';password=$password} 201
$session = Call-Api GET '/api/v1/auth/session' $learner $null 200
Assert-Passed ($session.role -eq 'LEARNER' -and $session.email -eq $email) 'BF-01 đăng ký và phiên HttpOnly'
$deny = Call-Api GET '/api/v1/practice/dashboard' $null $null 401
Assert-Passed ($deny.request_id -and $deny.error_code) 'API riêng tư yêu cầu đăng nhập'
$null = Call-Api PATCH '/api/v1/account/profile' $learner @{
    fullName='Kiểm thử nền tảng';currentLevel='INTRO';dailyGoal=5;showFurigana=$true
    showHanViet=$true;writingGrid='CROSS';showStrokeHint=$true;soundEnabled=$true
} 200
$library = Call-Api GET '/api/v1/curriculum/items?levelCode=N5' $null $null 200
Assert-Passed ([bool]$library.items.Count) 'BF-03 khách đọc từ điển N5'
$kanaItems = Call-Api GET '/api/v1/practice/items?kind=KANA&q=a' $learner $null 200
$kana = $kanaItems.items | Where-Object romaji -eq 'a' | Select-Object -First 1
Assert-Passed ($kana.item_id -gt 0) 'BF-02 dữ liệu mục học từ PostgreSQL'
$quiz = Call-Api POST '/api/v1/practice/quizzes' $learner @{mode='KANA_ROMAJI';count=5;level='INTRO';itemId=$kana.item_id} 201
$question = $quiz.questions[0]
Assert-Passed ($quiz.questions.Count -eq 5 -and $question.options.Count -eq 4 -and $question.prompt -eq $kana.item_text -and -not $question.correctOption) 'Quiz có 5 câu, 4 phương án, chưa lộ đáp án'
$answer = [Array]::IndexOf([object[]]$question.options, [object]'a') + 1
$answerPayload = @{questionId=$question.questionId;option=$answer}
$endpoint = "/api/v1/practice/quizzes/$($quiz.quizId)/answers"
$outside = Call-Api POST $endpoint $other $answerPayload 404
Assert-Passed ($outside.error_code -eq 'QUIZ_NOT_FOUND') 'Người khác không thể làm lượt quiz'
$graded = Call-Api POST $endpoint $learner $answerPayload 200
$gradedAgain = Call-Api POST $endpoint $learner $answerPayload 200
Assert-Passed ($graded.correct -and $graded.progress.masteryLevel -eq 1 -and $graded.progress.xpAwarded -eq 10 -and $gradedAgain.chosen -eq $graded.chosen) 'Đáp án cập nhật Leitner mức 1, XP và chống ghi trùng'
$writing = Call-Api POST '/api/v1/practice/writing' $learner @{itemId=$kana.item_id;mode='TRACE'} 201
Assert-Passed ($writing.strokeCount -eq 3 -and $writing.guide.Count -eq 3) 'Bắt đầu tô bằng 3 nét KanjiVG'
$strokeEndpoint = "/api/v1/practice/writing/$($writing.sessionId)/strokes"
$strokeResult = Call-Api POST $strokeEndpoint $learner @{requestId=[Guid]::NewGuid();points=@(@(.2845,.30275),@(.43,.318),@(.56,.302),@(.666,.254))} 200
Assert-Passed ($strokeResult.accepted -and $strokeResult.strokeIndex -eq 1) 'Máy chủ chấm đúng nét đầu của あ'
$startRecall = Call-Api POST '/api/v1/practice/writing' $learner @{itemId=$kana.item_id;mode='RECALL'} 201
Assert-Passed ($startRecall.guide.Count -eq 0) 'Nhớ viết ẩn nét mẫu'
for($i=1;$i -le 3;$i++){
    $wrong = Call-Api POST "/api/v1/practice/writing/$($startRecall.sessionId)/strokes" $learner @{requestId=[Guid]::NewGuid();points=@(@(0.01,0.01),@(0.03,0.03))} 200
}
Assert-Passed ($wrong.errorCount -eq 3 -and $wrong.usedHint -and $wrong.guide.Count -eq 3) 'Sai 3 lần mở gợi ý theo BR-14'
$stats = Call-Api GET '/api/v1/practice/dashboard' $learner $null 200
Assert-Passed ($stats.overview.total_xp -eq 10 -and $stats.overview.current_streak -eq 1 -and $stats.overview.today_completed -eq 1) 'Dashboard tính đúng XP, streak, mục tiêu ngày'
$daily = Call-Api GET '/api/v1/practice/activity?days=7' $learner $null 200
Assert-Passed ($daily.days.Count -eq 7 -and ($daily.days | Measure-Object -Property attempts -Sum).Sum -eq 1) 'Thống kê 7 ngày'
$listen = Call-Api POST '/api/v1/practice/quizzes' $learner @{mode='KANA_LISTEN';count=5;level='INTRO'} 201
$mp3 = Invoke-WebRequest ($base+$listen.questions[0].audioUrl) -TimeoutSec 5
Assert-Passed ($mp3.StatusCode -eq 200 -and $mp3.Headers['Content-Type'][0] -like 'audio/*') 'Quiz nghe tải MP3 từ Spring'
$openapi = Invoke-WebRequest "$base/api-docs/openapi.yaml" -TimeoutSec 5
$yaml = if ($openapi.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($openapi.Content) } else { $openapi.Content }
Assert-Passed ($yaml -match '/api/v1/classes' -and $yaml -match '/api/v1/curriculum/exams' -and $yaml -match '/api/v1/practice/writing') 'Swagger dùng OpenAPI ghép toàn bộ luồng'
