package com.GoldMiner.ui;

import javax.swing.*;
import java.awt.*;

import static com.GoldMiner.util.Img.loginbg;
import static com.GoldMiner.util.Img.logo;

public class Register extends JFrame {
    public Register() throws Exception {
        // 设置窗口属性
        this.setTitle("黄金矿工 - 注册");
        this.setIconImage(logo);
        this.setFont(new Font("幼圆", Font.BOLD, 18));
        this.setLayout(null);
        this.setSize(900, 600);
        this.setLocationRelativeTo(null);
        this.setAlwaysOnTop(true);
        this.setDefaultCloseOperation(WindowConstants.EXIT_ON_CLOSE);

        // 用户名输入框
        JLabel usernameLabel = new JLabel("用户名：");
        usernameLabel.setFont(new Font("幼圆", Font.BOLD, 18));
        JTextField usernameField = new JTextField(20);
        usernameField.setFont(new Font("幼圆", Font.BOLD, 18));

        // 密码输入框
        JLabel passwordLabel = new JLabel("密码：");
        passwordLabel.setFont(new Font("幼圆", Font.BOLD, 18));
        JPasswordField passwordField = new JPasswordField(20);
        passwordField.setFont(new Font("幼圆", Font.BOLD, 18));

        // 确认密码输入框
        JLabel confirmLabel = new JLabel("确认密码：");
        confirmLabel.setFont(new Font("幼圆", Font.BOLD, 18));
        JPasswordField confirmField = new JPasswordField(20);
        confirmField.setFont(new Font("幼圆", Font.BOLD, 18));

        // 注册和返回按钮
        JButton registerButton = new JButton("注册");
        JButton backButton = new JButton("返回");
        registerButton.setFont(new Font("幼圆", Font.BOLD, 18));
        backButton.setFont(new Font("幼圆", Font.BOLD, 18));

        // 创建自定义面板来放置组件
        JPanel registerPanel = new JPanel(null) {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                // 绘制背景图片
                g.drawImage(loginbg.getImage(), 0, 0, getWidth(), getHeight(), this);
            }
        };
        registerPanel.setBounds(0, 0, 900, 600);
        registerPanel.setOpaque(true);

        // 设置按钮位置
        registerButton.setBounds(300, 420, 100, 30);
        backButton.setBounds(500, 420, 100, 30);

        // 设置用户名输入框位置
        usernameLabel.setBounds(230, 240, 100, 30);
        usernameField.setBounds(320, 240, 300, 40);

        // 设置密码输入框位置
        passwordLabel.setBounds(250, 300, 80, 30);
        passwordField.setBounds(320, 300, 300, 40);

        // 设置确认密码输入框位置
        confirmLabel.setBounds(210, 360, 120, 30);
        confirmField.setBounds(320, 360, 300, 40);

        // 添加组件到 registerPanel
        registerPanel.add(usernameLabel);
        registerPanel.add(usernameField);
        registerPanel.add(passwordLabel);
        registerPanel.add(passwordField);
        registerPanel.add(confirmLabel);
        registerPanel.add(confirmField);
        registerPanel.add(registerButton);
        registerPanel.add(backButton);

        // 添加 registerPanel 到窗口
        this.add(registerPanel);

        // 注册按钮事件
        registerButton.addActionListener(e -> {
            String username = usernameField.getText();
            String password = new String(passwordField.getPassword());
            String confirm = new String(confirmField.getPassword());

            // 简单验证，不连接数据库
            if (username.isEmpty() || password.isEmpty()) {
                JOptionPane.showMessageDialog(this, "用户名或密码不能为空！", "错误", JOptionPane.ERROR_MESSAGE);
                return;
            }

            if (!password.equals(confirm)) {
                JOptionPane.showMessageDialog(this, "两次输入的密码不一致！", "错误", JOptionPane.ERROR_MESSAGE);
                return;
            }

            // 模拟注册成功
            JOptionPane.showMessageDialog(this, "注册成功！请返回登录。", "成功", JOptionPane.INFORMATION_MESSAGE);
            this.dispose(); // 关闭注册窗口
        });

        // 返回按钮事件
        backButton.addActionListener(e -> {
            try {
                new Login();
                this.dispose();
            } catch (Exception ex) {
                throw new RuntimeException(ex);
            }
        });

        this.setVisible(true);
    }
}