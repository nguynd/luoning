package com.yuddy.luoning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.util.List;

// Ban chup (snapshot) mot cau hoi tai thoi diem sinh de.
// Copy noi dung thay vi tro toi bang questions: giang vien sua/xoa cau hoi sau nay
// khong lam thay doi bai thi da lam.
@Entity
@Table(name = "attempt_questions", uniqueConstraints = @UniqueConstraint(columnNames = { "attempt_id", "position" }))
public class AttemptQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "attempt_id")
    private ExamAttempt attempt;

    // Thu tu cau trong de cua hoc vien nay (1, 2, 3...), moi hoc vien mot thu tu khac
    @Column(nullable = false)
    private int position;

    // ---- Phan chup tu Question ----
    @Column(nullable = false, length = 50)
    private String questionCode;

    @Column(nullable = false, length = 2000)
    private String content;

    @Column(nullable = false, length = 1000)
    private String optionA;
    @Column(nullable = false, length = 1000)
    private String optionB;
    @Column(length = 1000)
    private String optionC;
    @Column(length = 1000)
    private String optionD;
    @Column(length = 1000)
    private String optionE;
    @Column(length = 1000)
    private String optionF;

    @Column(nullable = false)
    private boolean multipleChoice;

    @Column(nullable = false, length = Question.MAX_OPTIONS)
    private String correctAnswers;

    @Column(nullable = false)
    private int difficulty;

    // ---- Phan hoc vien lam ----
    // Chu cai hoc vien chon, da sap xep, vi du "AC"; null = bo trong
    @Column(length = Question.MAX_OPTIONS)
    private String selectedAnswers;

    // null = chua cham
    private Boolean correct;

    public AttemptQuestion() {
    }

    public AttemptQuestion(ExamAttempt attempt, int position, Question source) {
        this.attempt = attempt;
        this.position = position;
        this.questionCode = source.getCode();
        this.content = source.getContent();
        List<String> options = source.getOptions();
        this.optionA = get(options, 0);
        this.optionB = get(options, 1);
        this.optionC = get(options, 2);
        this.optionD = get(options, 3);
        this.optionE = get(options, 4);
        this.optionF = get(options, 5);
        this.multipleChoice = source.isMultipleChoice();
        this.correctAnswers = source.getCorrectAnswers();
        this.difficulty = source.getDifficulty();
    }

    private static String get(List<String> list, int index) {
        return index < list.size() ? list.get(index) : null;
    }

    public List<String> getOptions() {
        return Question.toOptionList(optionA, optionB, optionC, optionD, optionE, optionF);
    }

    public Long getId() {
        return id;
    }

    public ExamAttempt getAttempt() {
        return attempt;
    }

    public int getPosition() {
        return position;
    }

    public String getQuestionCode() {
        return questionCode;
    }

    public String getContent() {
        return content;
    }

    public boolean isMultipleChoice() {
        return multipleChoice;
    }

    public String getCorrectAnswers() {
        return correctAnswers;
    }

    public int getDifficulty() {
        return difficulty;
    }

    public String getSelectedAnswers() {
        return selectedAnswers;
    }

    public void setSelectedAnswers(String selectedAnswers) {
        this.selectedAnswers = selectedAnswers;
    }

    public Boolean getCorrect() {
        return correct;
    }

    public void setCorrect(Boolean correct) {
        this.correct = correct;
    }
}
