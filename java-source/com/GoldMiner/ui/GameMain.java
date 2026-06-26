package com.GoldMiner.ui;

import javax.swing.*;
import java.awt.*;
import java.awt.event.*;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.locks.ReentrantLock;

import com.GoldMiner.util.Item;
import com.GoldMiner.util.Line;
import com.GoldMiner.util.Gold;
import com.GoldMiner.util.GoldMini;
import com.GoldMiner.util.GoldPlus;
import com.GoldMiner.util.Stone;

import static com.GoldMiner.util.Img.*;

public class GameMain extends JFrame {
    private final ReentrantLock lock = new ReentrantLock();
    public int delay = 20;
    private Line line;
    public static int count = 0;
    public List<Item> items = new ArrayList<>();
    private int level = 1;
    private int goal = level * 10;
    private long startTime;
    private long tim;
    private Thread gameThread;
    private Timer timer;

    public GameMain() {
        initGame();
    }

    private void initGame() {
        startTime = System.currentTimeMillis();
        tim = 60; // 初始化剩余时间为60秒
        line = new Line(this);
        initItem();
        initUI();

        // 添加窗口关闭监听器
        addWindowListener(new WindowAdapter() {
            @Override
            public void windowClosing(WindowEvent e) {
                exitGame();
            }
        });

        // 启动游戏线程
        startGameThread();
    }

    private void initItem() {
        items.clear(); // 确保每次都清空物品列表
        System.out.println("初始化游戏物品...");

        // 初始化金块
        for (int i = 0; i < 12; i++) {
            double x = Math.random();
            Gold gold;
            if (x < 0.4) {
                gold = new GoldMini();
            } else if (x < 0.8) {
                gold = new Gold();
            } else {
                gold = new GoldPlus();
            }

            boolean isPlaced = true;
            for (Item item : items) {
                if (gold.getRect().intersects(item.getRect())) {
                    isPlaced = false;
                    break;
                }
            }

            if (isPlaced) {
                items.add(gold);
            } else {
                i--;
            }
        }

        // 初始化石头
        for (int i = 0; i < 8; i++) {
            Stone stone = new Stone();
            boolean isPlaced = true;

            for (Item item : items) {
                if (stone.getRect().intersects(item.getRect())) {
                    isPlaced = false;
                    break;
                }
            }

            if (isPlaced) {
                items.add(stone);
            } else {
                i--;
            }
        }

        System.out.println("成功初始化 " + items.size() + " 个物品");
    }

    private void initUI() {
        setTitle("GoldMiner");
        setIconImage(logo);
        setSize(800, 600);
        setDefaultCloseOperation(JFrame.DISPOSE_ON_CLOSE); // 只释放窗口资源
        setLocationRelativeTo(null);
        setLayout(new BorderLayout());
        setResizable(false);

        // 创建游戏面板
        JPanel gamePanel = new JPanel() {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                // 绘制背景
                if (bg != null && bg.getImage() != null) {
                    g.drawImage(bg.getImage(), 0, 0, getWidth(), getHeight(), this);
                } else {
                    // 如果背景图片加载失败，绘制一个纯色背景以便调试
                    g.setColor(Color.GRAY);
                    g.fillRect(0, 0, getWidth(), getHeight());
                    g.setColor(Color.RED);
                    g.drawString("背景图片加载失败", 100, 100);
                }

                // 绘制线
                line.paint(g);

                // 绘制物品
                for (Item item : items) {
                    item.paint(g);
                }

                // 绘制游戏信息
                g.setColor(Color.WHITE);
                g.setFont(new Font("宋体", Font.BOLD, 20));
                g.drawString("分数: " + count, 20, 30);
                g.drawString("目标: " + goal, 20, 60);
                g.drawString("时间: " + tim + "秒", 20, 90);
                g.drawString("关卡: " + level, 20, 90 + 30);
            }
        };

        add(gamePanel, BorderLayout.CENTER);

        // 初始化菜单
        initMenuBar();

        // 添加鼠标和键盘监听器
        addMouseListener(new MouseAdapter() {
            @Override
            public void mouseClicked(MouseEvent e) {
                if (e.getButton() == 1) {
                    line.setState(1);
                }
            }
        });

        addKeyListener(new KeyListener() {
            @Override
            public void keyTyped(KeyEvent e) {}

            @Override
            public void keyPressed(KeyEvent e) {}

            @Override
            public void keyReleased(KeyEvent e) {
                if (e.getKeyCode() == KeyEvent.VK_DOWN) {
                    line.setState(1);
                } else if (e.getKeyCode() == KeyEvent.VK_ESCAPE) {
                    exitGame();
                }
            }
        });

        // 启动定时器刷新界面
        timer = new Timer(delay, e -> gamePanel.repaint());
        timer.start();

        setVisible(true);
    }

    private void initMenuBar() {
        JMenuBar menuBar = new JMenuBar();
        JMenu menuJMenu = new JMenu("功能");
        JMenu aboutMenu = new JMenu("关于");
        menuBar.add(menuJMenu);
        menuBar.add(aboutMenu);

        JMenuItem reLoginItem = new JMenuItem("重新登录");
        JMenuItem restartItem = new JMenuItem("重新开始游戏");
        JMenuItem exitGameItem = new JMenuItem("退出并保存进度");
        JMenuItem aboutItem = new JMenuItem("关于作者");
        JMenuItem aboutGameItem = new JMenuItem("关于游戏");
        JMenuItem helpItem = new JMenuItem("游戏帮助");

        menuJMenu.add(reLoginItem);
        menuJMenu.add(restartItem);
        menuJMenu.addSeparator();
        menuJMenu.add(exitGameItem);

        aboutMenu.add(aboutItem);
        aboutMenu.add(aboutGameItem);
        aboutMenu.addSeparator();
        aboutMenu.add(helpItem);

        // 设置菜单项事件
        reLoginItem.addActionListener(e -> {
            dispose();
            try {
                new Login();
            } catch (Exception ex) {
                ex.printStackTrace();
            }
        });

        restartItem.addActionListener(e -> restartGame());

        exitGameItem.addActionListener(e -> exitGame());

        aboutItem.addActionListener(e -> JOptionPane.showMessageDialog(this,
                "作者：XXX"));

        aboutGameItem.addActionListener(e -> JOptionPane.showMessageDialog(this,
                "《黄金矿工》是一款经典的塔防游戏，游戏中有多个关卡，通过收集金币、石头、物品，消灭敌人，最终过关。"));

        helpItem.addActionListener(e -> JOptionPane.showMessageDialog(this,
                "1. 点击鼠标左键，开始抓取\n2. 按下ESC键，退出游戏"));

        setJMenuBar(menuBar);
    }

    private void startGameThread() {
        gameThread = new Thread(() -> {
            while (true) {
                try {
                    lock.lock();

                    // 更新剩余时间
                    long elapsedTime = (System.currentTimeMillis() - startTime) / 1000;
                    tim = Math.max(0, 60 - elapsedTime);

                    System.out.println("count：" + count + "  tim：" + tim);

                    if (tim <= 0) {
                        SwingUtilities.invokeLater(() -> {
                            int choice = JOptionPane.showConfirmDialog(
                                    GameMain.this,
                                    "时间到！游戏结束。是否重新开始？",
                                    "游戏结束",
                                    JOptionPane.YES_NO_OPTION
                            );

                            if (choice == JOptionPane.YES_OPTION) {
                                restartGame();
                            } else {
                                exitGame();
                            }
                        });
                        break;
                    }

                    if (count >= goal) {
                        SwingUtilities.invokeLater(() -> {
                            int choice = JOptionPane.showConfirmDialog(
                                    GameMain.this,
                                    "恭喜过关！是否继续下一关？",
                                    "通关成功",
                                    JOptionPane.YES_NO_OPTION
                            );

                            if (choice == JOptionPane.YES_OPTION) {
                                level++;
                                goal = level * 10;
                                count = 0;
                                restartGame();
                            } else {
                                exitGame();
                            }
                        });
                        break;
                    }
                } finally {
                    lock.unlock();
                }

                try {
                    Thread.sleep(1000);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        });

        gameThread.start();
    }

    private void restartGame() {
        // 停止当前游戏线程和定时器
        if (gameThread != null && gameThread.isAlive()) {
            gameThread.interrupt();
        }

        if (timer != null) {
            timer.stop();
        }

        // 重新初始化游戏
        initGame();
    }

    public void exitGame() {
        // 停止线程和定时器
        if (gameThread != null && gameThread.isAlive()) {
            gameThread.interrupt();
        }

        if (timer != null) {
            timer.stop();
        }

        // 释放资源并关闭窗口
        dispose();

        // 如果是主窗口，退出应用程序
        if (isMainWindow()) {
            System.exit(0);
        }
    }

    private boolean isMainWindow() {
        // 判断是否为主窗口的逻辑
        // 这里简化处理，实际项目中可能需要更复杂的判断
        return true;
    }

    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> {
            try {
                // 设置UI风格为系统默认
                UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
                new GameMain();
            } catch (Exception e) {
                e.printStackTrace();
            }
        });
    }
}